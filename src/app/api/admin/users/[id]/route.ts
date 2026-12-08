import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import {
  deleteUser,
  toAdminUserSummary,
  updateUserPlan,
} from "@/lib/store";
import type { UserProfile } from "@/types";

export const dynamic = "force-dynamic";

const VALID_PLANS: UserProfile["plan"][] = ["Standard", "Ultra HD 4K"];

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await request.json()) as { plan?: UserProfile["plan"] };
    if (!body.plan || !VALID_PLANS.includes(body.plan)) {
      return NextResponse.json(
        { error: "Plan must be 'Standard' or 'Ultra HD 4K'." },
        { status: 400 }
      );
    }

    const updated = updateUserPlan(params.id, body.plan);
    if (!updated) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    return NextResponse.json({ user: toAdminUserSummary(updated) });
  } catch {
    return NextResponse.json(
      { error: "Failed to update user plan." },
      { status: 400 }
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const result = deleteUser(params.id);
  if (!result.ok) {
    return NextResponse.json(
      { error: result.error || "Failed to delete user." },
      { status: result.error === "User not found" ? 404 : 400 }
    );
  }

  return NextResponse.json({ ok: true });
}
