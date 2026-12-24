"use client";

import { FormEvent, useState } from "react";
import { Participant } from "livekit-client";
import {
  Lock,
  Megaphone,
  Mic,
  MicOff,
  Plus,
  Shield,
  Trash2,
  Users,
  X,
} from "lucide-react";

interface HostPanelProps {
  teams: string[];
  participants: Participant[];
  onCreateTeam: (teamName: string) => Promise<void>;
  onDeleteTeam: (teamName: string) => Promise<void>;
  onAssignTeam: (identity: string, team: string) => Promise<void>;
  onMuteParticipant: (identity: string, muted: boolean) => Promise<void>;
  onMuteAll: (muted: boolean) => Promise<void>;
  onForceTeamMode: (identity: string) => Promise<void>;
  onClose: () => void;
}

export function HostPanel({
  teams,
  participants,
  onCreateTeam,
  onDeleteTeam,
  onAssignTeam,
  onMuteParticipant,
  onMuteAll,
  onForceTeamMode,
  onClose,
}: HostPanelProps) {
  const [newTeamName, setNewTeamName] = useState("");
  const [busyKey, setBusyKey] = useState<string | null>(null);

  const nonHostParticipants = participants.filter(
    (p) => p.attributes?.role !== "host"
  );

  const handleAddTeam = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = newTeamName.trim();
    if (!trimmed || teams.includes(trimmed)) return;
    setBusyKey("create-team");
    try {
      await onCreateTeam(trimmed);
      setNewTeamName("");
    } finally {
      setBusyKey(null);
    }
  };

  const handleQuickAddTeam = async () => {
    let n = teams.length + 1;
    let candidate = `Team ${n}`;
    while (teams.includes(candidate)) {
      n += 1;
      candidate = `Team ${n}`;
    }
    setBusyKey("create-team");
    try {
      await onCreateTeam(candidate);
    } finally {
      setBusyKey(null);
    }
  };

  return (
    <div className="flex flex-col h-full bg-zinc-900 border-l border-zinc-800">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-zinc-800">
        <div className="flex items-center gap-2">
          <Shield className="w-4 h-4 text-purple-400" />
          <h2 className="font-semibold text-sm text-white">Host Controls</h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors"
          aria-label="Close host controls"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-6">
        {/* Global Audio Controls */}
        <section>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-2.5">
            Room Audio Controls
          </h3>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => onMuteAll(true)}
              className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-red-500/15 hover:bg-red-500/25 text-red-300 border border-red-500/30 text-xs font-semibold transition-colors"
            >
              <MicOff className="w-3.5 h-3.5" />
              <span>Mute All</span>
            </button>
            <button
              type="button"
              onClick={() => onMuteAll(false)}
              className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/30 text-xs font-semibold transition-colors"
            >
              <Mic className="w-3.5 h-3.5" />
              <span>Unmute All</span>
            </button>
          </div>
        </section>

        {/* Teams Section */}
        <section>
          <div className="flex items-center justify-between mb-2.5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
              Teams ({teams.length})
            </h3>
            <button
              type="button"
              onClick={handleQuickAddTeam}
              disabled={busyKey === "create-team"}
              className="text-xs text-indigo-400 hover:text-indigo-300 font-medium"
            >
              + Quick Add
            </button>
          </div>

          <form onSubmit={handleAddTeam} className="flex gap-2 mb-3">
            <input
              type="text"
              value={newTeamName}
              onChange={(e) => setNewTeamName(e.target.value)}
              placeholder="New team name..."
              className="flex-1 px-3 py-1.5 text-xs rounded-lg bg-zinc-950 border border-zinc-800 text-white placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <button
              type="submit"
              disabled={!newTeamName.trim() || busyKey === "create-team"}
              className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white text-xs font-medium"
            >
              <Plus className="w-3.5 h-3.5" />
              Add
            </button>
          </form>

          <div className="flex flex-wrap gap-1.5">
            {teams.map((t) => {
              const memberCount = nonHostParticipants.filter(
                (p) => p.attributes?.team === t
              ).length;
              return (
                <div
                  key={t}
                  className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-zinc-800 border border-zinc-700 text-xs text-zinc-200"
                >
                  <span>{t}</span>
                  <span className="text-[10px] text-zinc-400">
                    ({memberCount})
                  </span>
                  <button
                    type="button"
                    onClick={async () => {
                      setBusyKey(`del-${t}`);
                      try {
                        await onDeleteTeam(t);
                      } finally {
                        setBusyKey(null);
                      }
                    }}
                    disabled={busyKey === `del-${t}`}
                    className="text-zinc-500 hover:text-red-400 transition-colors ml-0.5"
                    title={`Delete ${t}`}
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              );
            })}
            {teams.length === 0 && (
              <p className="text-xs text-zinc-500">
                No teams yet. Add a team above to start assigning players.
              </p>
            )}
          </div>
        </section>

        {/* Participants Assignment & Mute Section */}
        <section>
          <div className="flex items-center gap-1.5 mb-2.5">
            <Users className="w-3.5 h-3.5 text-zinc-400" />
            <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
              Participants ({nonHostParticipants.length})
            </h3>
          </div>

          {nonHostParticipants.length === 0 ? (
            <div className="p-3 rounded-xl bg-zinc-950 border border-zinc-800 text-xs text-zinc-500 text-center">
              Waiting for participants to join...
            </div>
          ) : (
            <div className="space-y-2.5">
              {nonHostParticipants.map((p) => {
                const currentTeam = p.attributes?.team || "Unassigned";
                const talkMode = p.attributes?.talkMode || "team";
                const micEnabled = p.isMicrophoneEnabled;

                return (
                  <div
                    key={p.identity}
                    className="p-3 rounded-xl bg-zinc-950 border border-zinc-800 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-white truncate">
                          {p.name || p.identity}
                        </div>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          {talkMode === "all" ? (
                            <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-1.5 py-0.5 rounded bg-red-500/20 text-red-300">
                              <Megaphone className="w-2.5 h-2.5" />
                              LIVE
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[10px] font-medium px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300">
                              <Lock className="w-2.5 h-2.5" />
                              TEAM
                            </span>
                          )}
                          <span className="text-[10px] text-zinc-500">
                            {micEnabled ? "Mic On" : "Muted"}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-1">
                        {talkMode === "all" && (
                          <button
                            type="button"
                            onClick={() => onForceTeamMode(p.identity)}
                            className="px-2 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-[10px] font-medium"
                            title="Switch back to Team Whisper mode"
                          >
                            End Live
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            onMuteParticipant(p.identity, micEnabled)
                          }
                          className={`p-2 rounded-lg border transition-colors ${
                            micEnabled
                              ? "bg-zinc-800 hover:bg-red-500/20 text-zinc-200 hover:text-red-300 border-zinc-700 hover:border-red-500/40"
                              : "bg-red-500/20 hover:bg-emerald-500/20 text-red-300 hover:text-emerald-300 border-red-500/30 hover:border-emerald-500/40"
                          }`}
                          title={
                            micEnabled
                              ? "Mute participant"
                              : "Unmute participant"
                          }
                        >
                          {micEnabled ? (
                            <Mic className="w-3.5 h-3.5" />
                          ) : (
                            <MicOff className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    </div>

                    {/* Team Selector */}
                    <div className="flex items-center gap-2">
                      <label className="text-[11px] text-zinc-400 shrink-0">
                        Team:
                      </label>
                      <select
                        value={
                          teams.includes(currentTeam)
                            ? currentTeam
                            : "Unassigned"
                        }
                        disabled={busyKey === `assign-${p.identity}`}
                        onChange={async (e) => {
                          const targetTeam = e.target.value;
                          setBusyKey(`assign-${p.identity}`);
                          try {
                            await onAssignTeam(p.identity, targetTeam);
                          } finally {
                            setBusyKey(null);
                          }
                        }}
                        className="flex-1 px-2.5 py-1.5 text-xs rounded-lg bg-zinc-900 border border-zinc-700 text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      >
                        <option value="Unassigned">Unassigned</option>
                        {teams.map((t) => (
                          <option key={t} value={t}>
                            {t}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
