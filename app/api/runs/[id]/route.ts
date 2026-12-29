import { withObs } from "@/lib/obs";
import { getRun } from "@/lib/engine/store";
import { verifyChain } from "@/lib/engine/seal";

export const dynamic = "force-dynamic";

export const GET = withObs("/api/runs/[id]", async (_req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const { id } = await ctx.params;
  const run = getRun(id);
  if (!run) return Response.json({ error: "not found" }, { status: 404 });
  return Response.json({ run, verification: verifyChain(run.steps) });
});
