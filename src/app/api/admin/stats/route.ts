import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { getAdminStats } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const stats = getAdminStats();
  return NextResponse.json(stats);
}
