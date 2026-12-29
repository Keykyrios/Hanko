import { withObs, processStats } from "@/lib/obs";
import { summarize } from "@/lib/engine/metrics";

export const dynamic = "force-dynamic";

export const GET = withObs("/api/metrics", () => Response.json({ summary: summarize(), process: processStats() }));
