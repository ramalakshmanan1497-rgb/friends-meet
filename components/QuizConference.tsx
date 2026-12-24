"use client";

import { useEffect, useState } from "react";
import {
  ControlBar,
  GridLayout,
  ParticipantTile,
  useLocalParticipant,
  useParticipants,
  useRoomContext,
  useTracks,
} from "@livekit/components-react";
import { RoomEvent, Track } from "livekit-client";
import { Check, Copy, Lock, Megaphone, Users } from "lucide-react";
import { QuizAudioRenderer } from "./QuizAudioRenderer";
import { TalkModeToggle } from "./TalkModeToggle";

interface QuizConferenceProps {
  roomName: string;
  team: string;
}

export function QuizConference({ roomName, team }: QuizConferenceProps) {
  const room = useRoomContext();
  const participants = useParticipants();
  const { localParticipant } = useLocalParticipant();
  const [, setTick] = useState(0);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const onAttrChange = () => setTick((t) => t + 1);
    room.on(RoomEvent.ParticipantAttributesChanged, onAttrChange);
    return () => {
      room.off(RoomEvent.ParticipantAttributesChanged, onAttrChange);
    };
  }, [room]);

  const tracks = useTracks(
    [
      { source: Track.Source.Camera, withPlaceholder: true },
      { source: Track.Source.ScreenShare, withPlaceholder: false },
    ],
    { onlySubscribed: false }
  );

  const liveSpeakers = participants.filter((p) => {
    const pTeam = p.attributes?.team;
    const pMode = p.attributes?.talkMode;
    return pTeam !== "Host" && pMode === "all";
  });

  const copyInviteLink = async () => {
    const url = `${window.location.origin}/?room=${encodeURIComponent(roomName)}`;
    await navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const myMode = localParticipant.attributes?.talkMode || "team";

  return (
    <div className="flex flex-col h-screen w-screen bg-zinc-950 text-zinc-100 overflow-hidden">
      {/* Custom selective audio router */}
      <QuizAudioRenderer />

      {/* Top Header */}
      <header className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 bg-zinc-900 border-b border-zinc-800">
        <div className="flex items-center gap-3">
          <span className="font-bold text-base tracking-tight text-white">
            Quiz Meet
          </span>
          <span className="px-2.5 py-0.5 text-xs font-medium rounded-full bg-zinc-800 text-zinc-300 border border-zinc-700">
            Room: {roomName}
          </span>
          <span className="px-2.5 py-0.5 text-xs font-semibold rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
            {team}
          </span>
        </div>

        {/* Live Status Pill */}
        <div className="flex items-center gap-2 text-xs">
          {liveSpeakers.length > 0 ? (
            <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-500/20 text-red-300 border border-red-500/30">
              <Megaphone className="w-3.5 h-3.5" />
              <span>
                Answering Live:{" "}
                <strong>
                  {liveSpeakers.map((p) => p.name || p.identity).join(", ")}
                </strong>
              </span>
            </div>
          ) : (
            <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/25">
              <Lock className="w-3.5 h-3.5" />
              <span>Teams Deliberating Privately</span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2">
          <span className="flex items-center gap-1 text-xs text-zinc-400 mr-1">
            <Users className="w-3.5 h-3.5" />
            {participants.length}
          </span>
          <button
            type="button"
            onClick={copyInviteLink}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-zinc-700 transition-colors"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-400" />
                Copied Link
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                Copy Invite
              </>
            )}
          </button>
        </div>
      </header>

      {/* Video Grid */}
      <main className="flex-1 min-h-0 p-3 relative">
        <GridLayout tracks={tracks} style={{ height: "100%" }}>
          <ParticipantTile />
        </GridLayout>
      </main>

      {/* Bottom Controls */}
      <footer
        className={`flex flex-col sm:flex-row items-center justify-center gap-3 px-4 py-3 border-t transition-colors ${
          team !== "Host" && myMode === "all"
            ? "bg-red-950/40 border-red-800/60"
            : "bg-zinc-900 border-zinc-800"
        }`}
      >
        <TalkModeToggle />
        <div className="flex items-center">
          <ControlBar
            variation="minimal"
            controls={{
              microphone: true,
              camera: true,
              screenShare: true,
              leave: true,
              chat: false,
            }}
          />
        </div>
      </footer>
    </div>
  );
}
