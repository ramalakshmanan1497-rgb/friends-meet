import { NextRequest, NextResponse } from "next/server";
import { getRoomServiceClient } from "@/lib/livekit-server";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      room?: string;
      identity?: string;
      team?: string;
    };

    if (!body.room || !body.identity || !body.team) {
      return NextResponse.json(
        { error: "Missing room, identity, or team" },
        { status: 400 }
      );
    }

    const roomService = getRoomServiceClient();
    await roomService.updateParticipant(body.room, body.identity, {
      attributes: {
        role: "participant",
        team: body.team,
        talkMode: "team",
      },
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Failed to assign team:", err);
    return NextResponse.json(
      {
        error: err instanceof Error ? err.message : "Failed to assign team",
      },
      { status: 500 }
    );
  }
}
