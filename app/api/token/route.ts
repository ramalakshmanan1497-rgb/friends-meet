import { AccessToken } from "livekit-server-sdk";
import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
  const room = req.nextUrl.searchParams.get("room")?.trim() || "quiz-night";
  const username = req.nextUrl.searchParams.get("username")?.trim();
  const roleParam = req.nextUrl.searchParams.get("role")?.trim() || "participant";
  const isHost = roleParam === "host";

  if (!username) {
    return NextResponse.json({ error: "Missing username" }, { status: 400 });
  }

  const apiKey = process.env.LIVEKIT_API_KEY;
  const apiSecret = process.env.LIVEKIT_API_SECRET;

  if (!apiKey || !apiSecret) {
    return NextResponse.json(
      {
        error:
          "Server misconfigured: missing LIVEKIT_API_KEY or LIVEKIT_API_SECRET",
      },
      { status: 500 }
    );
  }

  const uniqueSuffix = Math.random().toString(36).slice(2, 6);
  const at = new AccessToken(apiKey, apiSecret, {
    identity: `${username}-${uniqueSuffix}`,
    name: username,
    attributes: {
      role: isHost ? "host" : "participant",
      team: isHost ? "Host" : "Unassigned",
      talkMode: isHost ? "all" : "team",
    },
  });

  at.addGrant({
    roomJoin: true,
    room,
    canPublish: true,
    canSubscribe: true,
    canPublishData: true,
    canUpdateOwnMetadata: true,
  });

  const token = await at.toJwt();
  return NextResponse.json({ token });
}
