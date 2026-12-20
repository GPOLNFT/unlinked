import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
  const forwardedFor = req.headers.get("x-forwarded-for");
  const realIp = req.headers.get("x-real-ip");
  const observedIp =
    forwardedFor?.split(",")[0]?.trim() || realIp || "127.0.0.1 (local)";

  return NextResponse.json({
    observedIp,
    userAgent: req.headers.get("user-agent") ?? "unknown",
    timestamp: new Date().toISOString(),
  });
}
