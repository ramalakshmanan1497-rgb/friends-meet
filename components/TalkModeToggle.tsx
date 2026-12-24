"use client";

import { useCallback, useEffect, useState } from "react";
import { useLocalParticipant } from "@livekit/components-react";
import { Lock, Megaphone, Radio } from "lucide-react";

export function TalkModeToggle() {
  const { localParticipant } = useLocalParticipant();
  const myTeam = localParticipant.attributes?.team || "Team 1";
  const [mode, setMode] = useState<"team" | "all">(
    myTeam === "Host" ? "all" : "team"
  );
  const [updating, setUpdating] = useState(false);

  const toggleMode = useCallback(async () => {
    if (myTeam === "Host" || updating) return;
    const nextMode = mode === "team" ? "all" : "team";
    setMode(nextMode);
    setUpdating(true);
    try {
      await localParticipant.setAttributes({
        ...localParticipant.attributes,
        talkMode: nextMode,
      });
    } catch (err) {
      console.error("Failed to update talkMode:", err);
      setMode(mode);
    } finally {
      setUpdating(false);
    }
  }, [localParticipant, mode, myTeam, updating]);

  // Press 'T' to quickly toggle Team vs. Everyone
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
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

  if (myTeam === "Host") {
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
      className={`flex items-center gap-2.5 px-5 py-2.5 rounded-xl font-bold text-sm text-white transition-all shadow-lg cursor-pointer select-none ${
        mode === "team"
          ? "bg-emerald-600 hover:bg-emerald-500 ring-2 ring-emerald-400/40"
          : "bg-red-600 hover:bg-red-500 ring-4 ring-red-500/40 animate-pulse"
      }`}
      title="Shortcut: press T"
    >
      {mode === "team" ? (
        <>
          <Lock className="w-4 h-4" />
          <span>Talking to {myTeam} Only — Click (or press T) to Answer</span>
        </>
      ) : (
        <>
          <Megaphone className="w-4 h-4" />
          <span>LIVE TO EVERYONE — Click (or press T) for Team Only</span>
        </>
      )}
    </button>
  );
}
