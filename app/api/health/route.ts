import { withObs, processStats } from "@/lib/obs";
import { providerMode } from "@/lib/engine/provider";
import { storeWritable } from "@/lib/engine/store";
import pkg from "@/package.json";

export const dynamic = "force-dynamic";

export const GET = withObs("/api/health", () => {
  const store = storeWritable();
  const body = {
    status: store ? "ok" : "degraded",
    version: pkg.version,
    provider: providerMode(),
    checks: { runStore: store ? "writable" : "not writable" },
    process: processStats(),
    time: new Date().toISOString(),
  };
  return Response.json(body, { status: store ? 200 : 503 });
});
