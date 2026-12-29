import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import type { AddressInfo } from "node:net";

process.env.DATA_DIR = ".data-test-gw";

import { gatewayMessages } from "../lib/gateway/core";
import { getSession } from "../lib/gateway/store";
import { verifyChain } from "../lib/engine/seal";

/* A real HTTP server standing in for api.anthropic.com. It records what it receives. */
let server: http.Server;
const received: any[] = [];
let calls = 0;

before(async () => {
  server = http.createServer((req, res) => {
    let raw = "";
    req.on("data", (c) => (raw += c));
    req.on("end", () => {
      calls++;
      const body = JSON.parse(raw);
      received.push({ headers: req.headers, body });
      res.setHeader("content-type", "application/json");
      res.end(JSON.stringify({ id: "msg_1", type: "message", role: "assistant", model: body.model, content: [{ type: "text", text: "hello back" }], usage: { input_tokens: 1000, output_tokens: 200 } }));
    });
  });
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  process.env.HANKO_UPSTREAM = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});
after(() => server.close());

const call = (run: string, content: string, extra: Record<string, string> = {}, body: Record<string, unknown> = {}) =>
  gatewayMessages(
    new Request("http://hanko.local/api/gateway/v1/messages", {
      method: "POST",
      headers: { "content-type": "application/json", "x-api-key": "sk-test-key", "x-hanko-run": run, ...extra },
      body: JSON.stringify({ model: "claude-haiku-test", max_tokens: 256, messages: [{ role: "user", content }], ...body }),
    }),
  );

test("forwards the real call, the caller's key, and meters real usage", async () => {
  const before = received.length;
  const r = await call("run_forward", "say hello", { "x-hanko-budget": "1" });
  assert.equal(r.status, 200);
  assert.equal((await r.json()).content[0].text, "hello back");
  assert.equal(received[before].headers["x-api-key"], "sk-test-key");
  // haiku placeholder price: 1000 in at $1/M + 200 out at $5/M = $0.002
  assert.equal(r.headers.get("x-hanko-cost"), "0.002000");
  const s = getSession("run_forward")!;
  assert.equal(s.totals.calls, 1);
  assert.equal(s.totals.tokensIn, 1000);
});

test("the api key is never stored", () => {
  const dump = JSON.stringify(getSession("run_forward"));
  assert.ok(!dump.includes("sk-test-key"));
});

test("masks personal data before it leaves, and records the mask", async () => {
  const before = received.length;
  await call("run_mask", "refund card 4242 4242 4242 4242 for jane.doe@example.test, phone +91 9876543210", { "x-hanko-budget": "1" });
  const sent = JSON.stringify(received[before].body);
  for (const raw of ["4242 4242 4242 4242", "jane.doe@example.test", "9876543210"]) assert.ok(!sent.includes(raw), `${raw} reached the provider`);
  assert.ok(sent.includes("[card]") && sent.includes("[email]") && sent.includes("[phone]"));
  assert.ok(getSession("run_mask")!.totals.masked >= 3);
});

test("masking can be switched off", async () => {
  const before = received.length;
  await call("run_nomask", "card 4242 4242 4242 4242", { "x-hanko-budget": "1", "x-hanko-mask": "off" });
  assert.ok(JSON.stringify(received[before].body).includes("4242 4242 4242 4242"));
});

test("budget breaker refuses the call BEFORE it is sent", async () => {
  const sentBefore = calls;
  // worst case: 256 output tokens at $5/M plus input is well above $0.0001
  const r = await call("run_budget", "hi", { "x-hanko-budget": "0.0001" });
  assert.equal(r.status, 402);
  assert.equal((await r.json()).error.type, "hanko_budget_exceeded");
  assert.equal(calls, sentBefore, "the provider must not have been called");
});

test("budget cannot be raised by a later call, and a halted run stays halted", async () => {
  await call("run_lock", "hi", { "x-hanko-budget": "0.0001" });
  const r = await call("run_lock", "hi again", { "x-hanko-budget": "50" });
  assert.equal(r.status, 429);
  assert.equal(getSession("run_lock")!.budgetUsd, 0.0001);
});

test("budget is enforced across calls in a run", async () => {
  // each real call costs $0.002; a $0.005 cap with 256 max_tokens (worst $0.0013 + input) allows two, then refuses
  let blocked = 0;
  for (let i = 0; i < 6; i++) {
    const r = await call("run_cum", `different question ${i}`, { "x-hanko-budget": "0.005" });
    if (r.status === 402) blocked++;
  }
  const s = getSession("run_cum")!;
  assert.ok(blocked >= 1);
  assert.ok(s.totals.costUsd <= 0.005);
});

test("loop guard stops the third identical request without calling the provider", async () => {
  const opts = { "x-hanko-budget": "5" };
  await call("run_loop", "same thing", opts);
  await call("run_loop", "same thing", opts);
  const sentBefore = calls;
  const r = await call("run_loop", "same thing", opts);
  assert.equal(r.status, 409);
  assert.equal((await r.json()).error.type, "hanko_loop_detected");
  assert.equal(calls, sentBefore);
});

test("call limit stops a run", async () => {
  const opts = { "x-hanko-budget": "5", "x-hanko-max-calls": "2" };
  await call("run_calls", "one", opts);
  await call("run_calls", "two", opts);
  const r = await call("run_calls", "three", opts);
  assert.equal(r.status, 429);
  assert.equal((await r.json()).error.type, "hanko_call_limit");
});

test("another key cannot touch someone else's run", async () => {
  const r = await gatewayMessages(
    new Request("http://hanko.local/x", {
      method: "POST",
      headers: { "content-type": "application/json", "x-api-key": "sk-other", "x-hanko-run": "run_forward" },
      body: JSON.stringify({ model: "claude-haiku-test", messages: [{ role: "user", content: "x" }] }),
    }),
  );
  assert.equal(r.status, 403);
});

test("every call is sealed in a verifiable chain", () => {
  const s = getSession("run_loop")!;
  assert.ok(s.steps.length >= 3);
  assert.equal(verifyChain(s.steps).ok, true);
  const bad = structuredClone(s.steps);
  bad[0].output = "edited";
  assert.equal(verifyChain(bad).ok, false);
});

test("sandbox model needs no key and shows what the model actually received", async () => {
  const r = await gatewayMessages(
    new Request("http://hanko.local/x", {
      method: "POST",
      headers: { "content-type": "application/json", "x-hanko-run": "run_sand" },
      body: JSON.stringify({ model: "hanko-sandbox", max_tokens: 200, messages: [{ role: "user", content: "my card is 4242 4242 4242 4242" }] }),
    }),
  );
  assert.equal(r.status, 200);
  const text = (await r.json()).content[0].text as string;
  assert.ok(text.includes("[card]") && !text.includes("4242 4242"));
});

test("streaming and missing key are refused clearly", async () => {
  const s = await call("run_stream", "x", {}, { stream: true });
  assert.equal(s.status, 400);
  const k = await gatewayMessages(new Request("http://hanko.local/x", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ model: "claude-haiku-test", messages: [{ role: "user", content: "x" }] }) }));
  assert.equal(k.status, 401);
});
