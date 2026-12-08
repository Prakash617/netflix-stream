import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import {
  deleteUser,
  getAllUsers,
  toAdminUserSummary,
} from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const users = getAllUsers().map(toAdminUserSummary);
  return NextResponse.json({ users, total: users.length });
}

export async function DELETE(request: NextRequest) {
  const session = getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json(
      { error: "User id query parameter is required." },
      { status: 400 }
    );
  }

  const result = deleteUser(id);
  if (!result.ok) {
    return NextResponse.json(
      { error: result.error || "Failed to delete user." },
      { status: result.error === "User not found" ? 404 : 400 }
    );
  }

  return NextResponse.json({ ok: true });
}
