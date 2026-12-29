import { clientIp, parseConfig, rateLimited, sse } from "@/lib/api";
import { executeRun } from "@/lib/engine/runtime";
import { addRun, getRun } from "@/lib/engine/store";
import { providerMode } from "@/lib/engine/provider";
import { observe } from "@/lib/obs";
import type { RunEvent } from "@/lib/engine/types";

export const dynamic = "force-dynamic";
export const maxDuration = 120;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function POST(req: Request) {
  const t0 = performance.now();
  if (rateLimited(clientIp(req))) {
    observe("/api/run", 429, 0);
    return Response.json({ error: "Too many runs. Try again in a minute." }, { status: 429 });
  }
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    observe("/api/run", 400, 0);
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const config = parseConfig(body);
  if (!config) {
    observe("/api/run", 400, 0);
    return Response.json({ error: "Unknown scenario" }, { status: 400 });
  }

  const enc = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      let open = true;
      const send = (e: RunEvent) => {
        if (open) {
          try {
            controller.enqueue(enc.encode(sse(e)));
          } catch {
            open = false;
          }
        }
      };
      try {
        if (config.replayOf) {
          // Replay re-reads a sealed trace. No model is called, so it costs nothing.
          const original = getRun(config.replayOf);
          if (!original) {
            send({ type: "halt", reason: "policy", message: "That sealed run no longer exists." });
          } else {
            send({ type: "run_started", id: original.id, config: { ...original.config, replayOf: original.id }, provider: providerMode() });
            const running = { steps: 0, toolCalls: 0, modelCalls: 0, tokensIn: 0, tokensOut: 0, costUsd: 0, latencyMs: 0, cacheHits: 0, redactions: 0, denied: 0 };
            for (const step of original.steps) {
              running.steps++;
              if (step.kind === "tool") running.toolCalls++;
              if (step.kind === "model") running.modelCalls++;
              running.tokensIn += step.tokensIn;
              running.tokensOut += step.tokensOut;
              running.costUsd += step.costUsd;
              send({ type: "step", step, totals: { ...running } });
              await sleep(90);
            }
            send({ type: "run_finished", run: original });
          }
        } else {
          const run = await executeRun(config, send);
          addRun(run);
        }
      } finally {
        open = false;
        try {
          controller.close();
        } catch {}
        observe("/api/run", 200, (performance.now() - t0) / 1000);
      }
    },
  });

  return new Response(stream, {
    headers: { "content-type": "text/event-stream; charset=utf-8", "cache-control": "no-store", "x-accel-buffering": "no" },
  });
}
