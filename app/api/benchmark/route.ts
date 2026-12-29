import { withObs } from "@/lib/obs";
import { runBenchmark } from "@/lib/engine/benchmark";
import { isLive, latestBenchmark, setLatest } from "@/lib/engine/latest";
import { clientIp, rateLimited, sse } from "@/lib/api";

export const dynamic = "force-dynamic";
export const maxDuration = 120;

export const GET = withObs("/api/benchmark", () => Response.json({ benchmark: latestBenchmark(), live: isLive() }));

export async function POST(req: Request) {
  if (rateLimited(clientIp(req), 3)) return Response.json({ error: "Benchmark can run 3 times a minute." }, { status: 429 });
  const enc = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const send = (o: unknown) => controller.enqueue(enc.encode(sse(o)));
      try {
        const b = await runBenchmark((done, total, label) => send({ type: "progress", done, total, label }));
        setLatest(b);
        send({ type: "done", benchmark: b });
      } catch (err) {
        send({ type: "error", message: String(err) });
      } finally {
        controller.close();
      }
    },
  });
  return new Response(stream, { headers: { "content-type": "text/event-stream; charset=utf-8", "cache-control": "no-store" } });
}
