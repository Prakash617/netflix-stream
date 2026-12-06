import { NextResponse } from "next/server";
import { getSessionFromCookies } from "@/lib/auth";
import {
  findUserById,
  getUserWatchHistory,
  getUserWatchlist,
  toPublicUser,
} from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = getSessionFromCookies();
  const user = session ? findUserById(session.userId) : undefined;

  return NextResponse.json({
    authenticated: Boolean(user),
    user: user ? toPublicUser(user) : null,
    watchlist: getUserWatchlist(user?.id),
    watchHistory: getUserWatchHistory(user?.id),
  });
}
