import { NextRequest, NextResponse } from "next/server";
import { SESSION_COOKIE_NAME, signSession } from "@/lib/auth";
import {
  createUser,
  findUserByEmail,
  getUserWatchHistory,
  getUserWatchlist,
  toPublicUser,
} from "@/lib/store";

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      name?: string;
      email?: string;
      password?: string;
    };

    const name = body.name?.trim() || "";
    const email = body.email?.trim().toLowerCase() || "";
    const password = body.password || "";

    if (name.length < 2) {
      return NextResponse.json(
        { error: "Please enter a name of at least 2 characters." },
        { status: 400 }
      );
    }

    if (!email.includes("@")) {
      return NextResponse.json(
        { error: "Please enter a valid email address." },
        { status: 400 }
      );
    }

    if (password.length < 6) {
      return NextResponse.json(
        { error: "Password must be at least 6 characters." },
        { status: 400 }
      );
    }

    if (findUserByEmail(email)) {
      return NextResponse.json(
        { error: "An account with this email already exists." },
        { status: 409 }
      );
    }

    const user = createUser({ name, email, password });
    const token = signSession({ userId: user.id, email: user.email });

    const response = NextResponse.json(
      {
        user: toPublicUser(user),
        watchlist: getUserWatchlist(user.id),
        watchHistory: getUserWatchHistory(user.id),
      },
      { status: 201 }
    );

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
      { error: "Failed to register account." },
      { status: 400 }
    );
  }
}
