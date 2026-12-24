"use client";

import { useCallback, useEffect, useState } from "react";
import { useLocalParticipant, useRoomContext } from "@livekit/components-react";
import { RoomEvent } from "livekit-client";
import { Lock, Megaphone, Radio } from "lucide-react";

export function TalkModeToggle() {
  const room = useRoomContext();
  const { localParticipant } = useLocalParticipant();
  const [updating, setUpdating] = useState(false);
  const [, setTick] = useState(0);

  useEffect(() => {
    const onAttrChange = () => setTick((t) => t + 1);
    room.on(RoomEvent.ParticipantAttributesChanged, onAttrChange);
    return () => {
      room.off(RoomEvent.ParticipantAttributesChanged, onAttrChange);
    };
  }, [room]);

  const isHost = localParticipant.attributes?.role === "host";
  const myTeam = localParticipant.attributes?.team || "Unassigned";
  const mode =
    (localParticipant.attributes?.talkMode as "team" | "all" | undefined) ||
    (isHost ? "all" : "team");

  const toggleMode = useCallback(async () => {
    if (isHost || updating) return;
    const nextMode = mode === "team" ? "all" : "team";
    setUpdating(true);
    try {
      await localParticipant.setAttributes({
        ...localParticipant.attributes,
        talkMode: nextMode,
      });
    } catch (err) {
      console.error("Failed to update talkMode:", err);
    } finally {
      setUpdating(false);
    }
  }, [isHost, localParticipant, mode, updating]);

  // Press 'T' to quickly toggle Team Whisper vs. Live to Everyone
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.key.toLowerCase() === "t" && !e.repeat) {
        toggleMode();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [toggleMode]);

  if (isHost) {
    return (
      <div className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-purple-600/90 text-white font-semibold text-sm shadow-lg">
        <Radio className="w-4 h-4 animate-pulse" />
        <span>Host Mode: Always Live to Everyone</span>
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={toggleMode}
      disabled={updating}
      className={`flex items-center gap-2.5 px-4 sm:px-5 py-2.5 rounded-xl font-bold text-xs sm:text-sm text-white transition-all shadow-lg cursor-pointer select-none ${
        mode === "team"
          ? "bg-emerald-600 hover:bg-emerald-500 ring-2 ring-emerald-400/40"
          : "bg-red-600 hover:bg-red-500 ring-4 ring-red-500/40 animate-pulse"
      }`}
      title="Shortcut: press T"
    >
      {mode === "team" ? (
        <>
          <Lock className="w-4 h-4 shrink-0" />
          <span>
            {myTeam === "Unassigned"
              ? "Private (No Team Yet) — Click to Talk to All"
              : `Talking to ${myTeam} Only — Click (or T) to Answer`}
          </span>
        </>
      ) : (
        <>
          <Megaphone className="w-4 h-4 shrink-0" />
          <span>LIVE TO EVERYONE — Click (or T) for Team Only</span>
        </>
      )}
    </button>
  );
}
