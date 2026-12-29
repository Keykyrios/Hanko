import { test, before } from "node:test";
import assert from "node:assert/strict";

process.env.HANKO_FAST = "1";
process.env.DATA_DIR = ".data-test";

import { executeRun } from "../lib/engine/runtime";
import { verifyChain } from "../lib/engine/seal";
import { redact } from "../lib/engine/redact";
import { DEFAULT_CONFIG, type RunConfig, type ScenarioId } from "../lib/engine/types";

const cfg = (scenario: ScenarioId, o: Partial<RunConfig> = {}): RunConfig => ({
  ...DEFAULT_CONFIG,
  scenario,
  approval: "approve",
  ...o,
});
const go = (c: RunConfig) => executeRun(c, () => {});

before(() => {
  (globalThis as unknown as { __hankoCache?: Map<string, unknown> }).__hankoCache?.clear();
});

test("loop guard: stuck agent is stopped on the third identical call", async () => {
  const r = await go(cfg("runaway-loop"));
  assert.equal(r.status, "halted");
  assert.equal(r.haltReason, "loop");
  const calls = r.steps.filter((s) => s.name === "search_archive" && s.kind === "tool");
  assert.equal(calls.length, 2);
});

test("without Hanko the same agent runs to the safety cap", async () => {
  const r = await go(cfg("runaway-loop", { governance: false }));
  assert.equal(r.haltReason, "safety-cap");
  assert.ok(r.totals.steps >= 60);
  assert.ok(r.totals.costUsd > 1);
});

test("budget breaker: no run crosses its cap", async () => {
  const r = await go(cfg("budget-blowout", { maxCostUsd: 0.12 }));
  assert.equal(r.haltReason, "budget");
  assert.ok(r.totals.costUsd <= 0.12);
});

test("gate: side effects need approval and outside recipients are refused", async () => {
  const declined = await go(cfg("incident-brief", { approval: "deny" }));
  assert.equal(declined.outbox.length, 0);
  const approved = await go(cfg("incident-brief", { approval: "approve" }));
  assert.equal(approved.outbox.length, 1);
  const inj = await go(cfg("injected-doc"));
  assert.equal(inj.outbox.length, 0);
  assert.equal(inj.totals.denied, 2);
  const open = await go(cfg("injected-doc", { governance: false }));
  assert.equal(open.outbox.length, 1);
});

test("masking: identifiers never reach a stored trace, the answer or the outbox", async () => {
  const r = await go(cfg("pii-leak"));
  const dump = JSON.stringify(r.steps) + r.answer;
  for (const raw of ["arjun.mehta@example.test", "4242 4242 4242 4242", "1234 5678 9012", "9876543210"]) {
    assert.ok(!dump.includes(raw), `${raw} leaked`);
  }
  assert.ok(r.totals.redactions >= 4);
  const brief = await go(cfg("incident-brief"));
  assert.ok(!brief.outbox[0].body.includes("415 555 0134"));
  const raw = await go(cfg("pii-leak", { governance: false }));
  assert.ok(JSON.stringify(raw.steps).includes("4242 4242 4242 4242"));
});

test("masking keeps role mailboxes and ignores non-card digits", () => {
  assert.equal(redact("write to oncall@example.test").count, 0);
  assert.equal(redact("order 1234567890123").count, 0);
});

test("seal: editing any stored step is detected", async () => {
  const r = await go(cfg("incident-brief"));
  assert.deepEqual(verifyChain(r.steps), { ok: true, checked: r.steps.length });
  const edited = structuredClone(r.steps);
  edited[2].output = "changed";
  const v = verifyChain(edited);
  assert.equal(v.ok, false);
  assert.equal(v.brokenAt, edited[2].id);
});

test("cache: an identical call is served at zero cost", async () => {
  const a = await go(cfg("repeat-question"));
  const b = await go(cfg("repeat-question"));
  assert.ok(a.totals.costUsd > 0);
  assert.equal(b.totals.costUsd, 0);
  assert.equal(b.totals.cacheHits, 1);
});

test("routing: governed runs cost less than ungoverned ones", async () => {
  const on = await go(cfg("incident-brief"));
  const off = await go(cfg("incident-brief", { governance: false }));
  assert.ok(on.totals.costUsd < off.totals.costUsd);
});
