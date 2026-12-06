import { NextRequest, NextResponse } from "next/server";
import { SESSION_COOKIE_NAME, signSession, verifyPassword } from "@/lib/auth";
import {
  findUserByEmail,
  getUserWatchHistory,
  getUserWatchlist,
  toPublicUser,
} from "@/lib/store";

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      email?: string;
      password?: string;
    };

    const email = body.email?.trim() || "";
    const password = body.password || "";

    if (!email || !password) {
      return NextResponse.json(
        { error: "Email and password are required." },
        { status: 400 }
      );
    }

    const user = findUserByEmail(email);
    if (!user || !verifyPassword(password, user.passwordHash)) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    const token = signSession({ userId: user.id, email: user.email });
    const response = NextResponse.json({
      user: toPublicUser(user),
      watchlist: getUserWatchlist(user.id),
      watchHistory: getUserWatchHistory(user.id),
    });

    response.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });

    return response;
  } catch {
    return NextResponse.json(
      { error: "Failed to process sign-in request." },
      { status: 400 }
    );
  }
}
