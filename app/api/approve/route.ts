import { decide } from "@/lib/engine/approvals";
import { withObs } from "@/lib/obs";

export const dynamic = "force-dynamic";

export const POST = withObs("/api/approve", async (req: Request) => {
  const b = (await req.json().catch(() => null)) as { runId?: string; approve?: boolean } | null;
  if (!b || typeof b.runId !== "string" || typeof b.approve !== "boolean") {
    return Response.json({ error: "runId and approve are required" }, { status: 400 });
  }
  const ok = decide(b.runId, b.approve);
  return Response.json({ ok }, { status: ok ? 200 : 404 });
});
