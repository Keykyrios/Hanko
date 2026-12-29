import { withObs } from "@/lib/obs";
import { getSession } from "@/lib/gateway/store";
import { verifyChain } from "@/lib/engine/seal";

export const dynamic = "force-dynamic";

export const GET = withObs("/api/gateway/runs/[id]", async (_req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const { id } = await ctx.params;
  const s = getSession(id);
  if (!s) return Response.json({ error: "not found" }, { status: 404 });
  const { loops, keyTag, ...pub } = s;
  void loops;
  void keyTag;
  return Response.json({ run: pub, verification: verifyChain(s.steps) });
});
