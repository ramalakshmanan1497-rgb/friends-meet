"use client";

import { FormEvent, Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { LiveKitRoom } from "@livekit/components-react";
import { Headphones, Lock, Megaphone, Sparkles } from "lucide-react";
import { QuizConference } from "@/components/QuizConference";

const TEAMS = [
  "Host",
  "Team 1",
  "Team 2",
  "Team 3",
  "Team 4",
  "Team 5",
  "Team 6",
];

function LobbyAndRoom() {
  const searchParams = useSearchParams();
  const [username, setUsername] = useState("");
  const [team, setTeam] = useState("Team 1");
  const [roomName, setRoomName] = useState("quiz-night");
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const urlRoom = searchParams.get("room");
    if (urlRoom) {
      setRoomName(urlRoom);
    }
  }, [searchParams]);

  const handleJoin = async (e: FormEvent) => {
    e.preventDefault();
    if (!username.trim()) return;

    setLoading(true);
    setError(null);

    try {
      const params = new URLSearchParams({
        room: roomName.trim() || "quiz-night",
        username: username.trim(),
        team,
      });
      const res = await fetch(`/api/token?${params.toString()}`);
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to get room token");
      }
      setToken(data.token);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  if (token) {
    const serverUrl = process.env.NEXT_PUBLIC_LIVEKIT_URL;
    if (!serverUrl) {
      return (
        <div className="min-h-screen flex items-center justify-center p-6 bg-zinc-950 text-red-400">
          Missing NEXT_PUBLIC_LIVEKIT_URL in your environment variables.
        </div>
      );
    }

    return (
      <LiveKitRoom
        video={true}
        audio={true}
        token={token}
        serverUrl={serverUrl}
        data-lk-theme="default"
        onDisconnected={() => setToken(null)}
      >
        <QuizConference roomName={roomName} team={team} />
      </LiveKitRoom>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-zinc-950">
      <div className="w-full max-w-md bg-zinc-900 border border-zinc-800 rounded-2xl p-6 shadow-2xl">
        <div className="flex items-center gap-2.5 mb-2">
          <div className="p-2 rounded-xl bg-indigo-500/20 text-indigo-400">
            <Sparkles className="w-5 h-5" />
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight">
            Quiz Meet
          </h1>
        </div>
        <p className="text-sm text-zinc-400 mb-6">
          One video room. Whisper privately with your teammate, then go live to
          answer.
        </p>

        <form onSubmit={handleJoin} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-zinc-300 mb-1.5">
              Your Name
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Vignesh"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-white placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-300 mb-1.5">
              Select Role / Team
            </label>
            <div className="grid grid-cols-2 gap-2">
              {TEAMS.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTeam(t)}
                  className={`px-3 py-2 rounded-xl text-sm font-medium border transition-all ${
                    team === t
                      ? t === "Host"
                        ? "bg-purple-600 border-purple-400 text-white"
                        : "bg-indigo-600 border-indigo-400 text-white"
                      : "bg-zinc-950 border-zinc-800 text-zinc-300 hover:border-zinc-700"
                  }`}
                >
                  {t === "Host" ? "🎙️ Quiz Host" : t}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-300 mb-1.5">
              Room Code
            </label>
            <input
              type="text"
              value={roomName}
              onChange={(e) => setRoomName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-white placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-red-500/15 border border-red-500/30 text-red-300 text-xs">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading || !username.trim()}
            className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-semibold transition-colors shadow-lg"
          >
            {loading ? "Joining..." : "Join Quiz Room"}
          </button>
        </form>

        <div className="mt-6 pt-4 border-t border-zinc-800 space-y-2 text-xs text-zinc-400">
          <div className="flex items-center gap-2">
            <Lock className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span>Default mode: Only your teammate hears you.</span>
          </div>
          <div className="flex items-center gap-2">
            <Megaphone className="w-3.5 h-3.5 text-red-400 shrink-0" />
            <span>Press T or click the red button to answer to everyone.</span>
          </div>
          <div className="flex items-center gap-2">
            <Headphones className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
            <span>Wear earphones to avoid echo between devices.</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-zinc-950 text-zinc-400">
          Loading...
        </div>
      }
    >
      <LobbyAndRoom />
    </Suspense>
  );
}
