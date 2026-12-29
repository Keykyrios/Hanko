import { withObs } from "@/lib/obs";
import { gwSummary } from "@/lib/gateway/store";

export const dynamic = "force-dynamic";

export const GET = withObs("/api/gateway/summary", () => Response.json(gwSummary()));
