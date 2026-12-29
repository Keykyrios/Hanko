import { withObs } from "@/lib/obs";
import { listRuns } from "@/lib/engine/store";

export const dynamic = "force-dynamic";

export const GET = withObs("/api/runs", () =>
  Response.json(
    listRuns()
      .slice(-50)
      .reverse()
      .map((r) => ({ id: r.id, scenario: r.config.scenario, governance: r.config.governance, status: r.status, haltReason: r.haltReason, costUsd: r.totals.costUsd, steps: r.totals.steps, startedAt: r.startedAt })),
  ),
);
