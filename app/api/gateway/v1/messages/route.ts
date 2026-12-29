import { clientIp, rateLimited } from "@/lib/api";
import { gatewayMessages } from "@/lib/gateway/core";
import { observe } from "@/lib/obs";

export const dynamic = "force-dynamic";
export const maxDuration = 90;

export async function POST(req: Request) {
  const t0 = performance.now();
  if (rateLimited(clientIp(req), 60)) {
    observe("/api/gateway/v1/messages", 429, 0);
    return Response.json({ type: "error", error: { type: "rate_limit_error", message: "Too many requests. Try again in a minute." } }, { status: 429 });
  }
  try {
    const res = await gatewayMessages(req);
    observe("/api/gateway/v1/messages", res.status, (performance.now() - t0) / 1000);
    return res;
  } catch (err) {
    observe("/api/gateway/v1/messages", 500, (performance.now() - t0) / 1000);
    return Response.json({ type: "error", error: { type: "api_error", message: "Internal error" } }, { status: 500 });
  }
}
