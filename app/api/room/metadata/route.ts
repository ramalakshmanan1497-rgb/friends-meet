import { NextRequest, NextResponse } from "next/server";
import { getRoomServiceClient } from "@/lib/livekit-server";
import { QuizRoomMetadata } from "@/lib/types";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      room?: string;
      metadata?: QuizRoomMetadata;
    };

    if (!body.room || !body.metadata) {
      return NextResponse.json(
        { error: "Missing room or metadata" },
        { status: 400 }
      );
    }

    const roomService = getRoomServiceClient();
    await roomService.updateRoomMetadata(
      body.room,
      JSON.stringify(body.metadata)
    );

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Failed to update room metadata:", err);
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Failed to update room metadata",
      },
      { status: 500 }
    );
  }
}
