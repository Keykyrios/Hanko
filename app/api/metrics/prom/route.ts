import { withObs, promText } from "@/lib/obs";

export const dynamic = "force-dynamic";

export const GET = withObs(
  "/api/metrics/prom",
  () => new Response(promText(), { headers: { "content-type": "text/plain; version=0.0.4; charset=utf-8" } }),
);
