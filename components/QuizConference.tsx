"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  GridLayout,
  ParticipantTile,
  VideoTrack,
  isTrackReference,
  useLocalParticipant,
  useParticipants,
  useRoomContext,
  useTracks,
} from "@livekit/components-react";
import {
  DataPacket_Kind,
  Participant,
  RemoteParticipant,
  RoomEvent,
  Track,
} from "livekit-client";
import {
  Check,
  Copy,
  Lock,
  LogOut,
  Megaphone,
  MessageSquare,
  Mic,
  MicOff,
  MonitorUp,
  Shield,
  Users,
  Video,
  VideoOff,
} from "lucide-react";
import {
  CHAT_TOPIC,
  CONTROL_TOPIC,
  ChatMessage,
  HostControlPayload,
  QuizRoomMetadata,
  parseRoomMetadata,
} from "@/lib/types";
import { QuizAudioRenderer } from "./QuizAudioRenderer";
import { TalkModeToggle } from "./TalkModeToggle";
import { ChatPanel } from "./ChatPanel";
import { HostPanel } from "./HostPanel";

interface QuizConferenceProps {
  roomName: string;
}

type SidebarTab = "none" | "chat" | "host";

export function QuizConference({ roomName }: QuizConferenceProps) {
  const room = useRoomContext();
  const participants = useParticipants();
  const {
    localParticipant,
    isMicrophoneEnabled,
    isCameraEnabled,
    isScreenShareEnabled,
  } = useLocalParticipant();

  const [, setAttrTick] = useState(0);
  const [roomMeta, setRoomMeta] = useState<QuizRoomMetadata>(() =>
    parseRoomMetadata(room.metadata)
  );
  const [sidebar, setSidebar] = useState<SidebarTab>("none");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [copied, setCopied] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const isHost = localParticipant.attributes?.role === "host";
  const myTeam = localParticipant.attributes?.team || "Unassigned";
  const myMode = localParticipant.attributes?.talkMode || "team";

  const showToast = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(timer);
  }, [toast]);

  // Open Host Controls by default for Host on larger screens
  useEffect(() => {
    if (isHost && typeof window !== "undefined" && window.innerWidth >= 1024) {
      setSidebar("host");
    }
  }, [isHost]);

  // Sync room metadata (teams + chatLocked) and participant attributes
  useEffect(() => {
    setRoomMeta(parseRoomMetadata(room.metadata));

    const onRoomMetaChanged = (metadata: string) => {
      const next = parseRoomMetadata(metadata);
      setRoomMeta((prev) => {
        if (prev.chatLocked !== next.chatLocked) {
          showToast(
            next.chatLocked
              ? "Host locked the meeting chat"
              : "Host unlocked the meeting chat"
          );
        }
        return next;
      });
    };

    const onAttrChanged = (
      changed: Record<string, string>,
      participant: Participant
    ) => {
      setAttrTick((t) => t + 1);
      if (participant.isLocal && changed.team) {
        showToast(
          changed.team === "Unassigned"
            ? "You were moved to Unassigned"
            : `Host assigned you to ${changed.team}`
        );
      }
    };

    room.on(RoomEvent.RoomMetadataChanged, onRoomMetaChanged);
    room.on(RoomEvent.ParticipantAttributesChanged, onAttrChanged);

    return () => {
      room.off(RoomEvent.RoomMetadataChanged, onRoomMetaChanged);
      room.off(RoomEvent.ParticipantAttributesChanged, onAttrChanged);
    };
  }, [room, showToast]);

  // Handle incoming Chat & Host Control data packets
  useEffect(() => {
    const decoder = new TextDecoder();

    const onDataReceived = async (
      payload: Uint8Array,
      participant?: RemoteParticipant,
      _kind?: DataPacket_Kind,
      topic?: string
    ) => {
      try {
        const text = decoder.decode(payload);
        if (topic === CHAT_TOPIC) {
          const msg = JSON.parse(text) as ChatMessage;
          setMessages((prev) => [...prev, msg]);
          setSidebar((current) => {
            if (current !== "chat") {
              setUnreadCount((c) => c + 1);
            }
            return current;
          });
        } else if (topic === CONTROL_TOPIC) {
          // Only accept host control commands from a Host
          if (participant?.attributes?.role !== "host") return;
          const cmd = JSON.parse(text) as HostControlPayload;

          if (cmd.type === "HOST_MUTE") {
            const isTarget =
              cmd.targetIdentity === "ALL" ||
              cmd.targetIdentity === localParticipant.identity;
            if (isTarget && !isHost) {
              await localParticipant.setMicrophoneEnabled(!cmd.muted);
              showToast(
                cmd.muted
                  ? "Host muted your microphone"
                  : "Host unmuted your microphone"
              );
            }
          } else if (cmd.type === "HOST_FORCE_TEAM_MODE") {
            if (cmd.targetIdentity === localParticipant.identity && !isHost) {
              await localParticipant.setAttributes({
                ...localParticipant.attributes,
                talkMode: "team",
              });
              showToast("Host switched you back to Team Whisper mode");
            }
          }
        }
      } catch (err) {
        console.error("Error parsing data message:", err);
      }
    };

    room.on(RoomEvent.DataReceived, onDataReceived);
    return () => {
      room.off(RoomEvent.DataReceived, onDataReceived);
    };
  }, [room, localParticipant, isHost, showToast]);

  // Persist room metadata via server API
  const saveRoomMetadata = useCallback(
    async (next: QuizRoomMetadata) => {
      setRoomMeta(next);
      const res = await fetch("/api/room/metadata", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ room: roomName, metadata: next }),
      });
      if (!res.ok) {
        showToast("Failed to update room settings");
      }
    },
    [roomName, showToast]
  );

  const handleCreateTeam = useCallback(
    async (teamName: string) => {
      const next: QuizRoomMetadata = {
        ...roomMeta,
        teams: [...roomMeta.teams, teamName],
      };
      await saveRoomMetadata(next);
    },
    [roomMeta, saveRoomMetadata]
  );

  const handleAssignTeam = useCallback(
    async (identity: string, team: string) => {
      const res = await fetch("/api/room/assign-team", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ room: roomName, identity, team }),
      });
      if (!res.ok) {
        showToast("Failed to assign team");
      }
    },
    [roomName, showToast]
  );

  const handleDeleteTeam = useCallback(
    async (teamName: string) => {
      const next: QuizRoomMetadata = {
        ...roomMeta,
        teams: roomMeta.teams.filter((t) => t !== teamName),
      };
      await saveRoomMetadata(next);

      // Reassign any members currently in the deleted team to Unassigned
      const affected = participants.filter(
        (p) => p.attributes?.role !== "host" && p.attributes?.team === teamName
      );
      await Promise.all(
        affected.map((p) => handleAssignTeam(p.identity, "Unassigned"))
      );
    },
    [roomMeta, saveRoomMetadata, participants, handleAssignTeam]
  );

  const handleToggleChatLock = useCallback(async () => {
    await saveRoomMetadata({
      ...roomMeta,
      chatLocked: !roomMeta.chatLocked,
    });
  }, [roomMeta, saveRoomMetadata]);

  const sendControlCommand = useCallback(
    async (cmd: HostControlPayload) => {
      const encoded = new TextEncoder().encode(JSON.stringify(cmd));
      await localParticipant.publishData(encoded, {
        reliable: true,
        topic: CONTROL_TOPIC,
      });
    },
    [localParticipant]
  );

  const handleMuteParticipant = useCallback(
    async (identity: string, muted: boolean) => {
      await sendControlCommand({
        type: "HOST_MUTE",
        targetIdentity: identity,
        muted,
      });
    },
    [sendControlCommand]
  );

  const handleMuteAll = useCallback(
    async (muted: boolean) => {
      await sendControlCommand({
        type: "HOST_MUTE",
        targetIdentity: "ALL",
        muted,
      });
      showToast(muted ? "Muted all participants" : "Unmuted all participants");
    },
    [sendControlCommand, showToast]
  );

  const handleForceTeamMode = useCallback(
    async (identity: string) => {
      await sendControlCommand({
        type: "HOST_FORCE_TEAM_MODE",
        targetIdentity: identity,
      });
    },
    [sendControlCommand]
  );

  const handleSendMessage = useCallback(
    async (text: string) => {
      const msg: ChatMessage = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        senderIdentity: localParticipant.identity,
        senderName: localParticipant.name || localParticipant.identity,
        senderTeam: myTeam,
        isHost,
        text,
        timestamp: Date.now(),
      };
      const encoded = new TextEncoder().encode(JSON.stringify(msg));
      await localParticipant.publishData(encoded, {
        reliable: true,
        topic: CHAT_TOPIC,
      });
      setMessages((prev) => [...prev, msg]);
    },
    [localParticipant, myTeam, isHost]
  );

  // Video & Screen Share tracks
  const cameraTracks = useTracks(
    [{ source: Track.Source.Camera, withPlaceholder: true }],
    { onlySubscribed: false }
  );
  const screenShareTracks = useTracks(
    [{ source: Track.Source.ScreenShare, withPlaceholder: false }],
    { onlySubscribed: false }
  );

  const activeScreenShare = useMemo(
    () => screenShareTracks.find((t) => isTrackReference(t)),
    [screenShareTracks]
  );

  const liveSpeakers = participants.filter((p) => {
    const pRole = p.attributes?.role;
    const pMode = p.attributes?.talkMode;
    return pRole !== "host" && pMode === "all";
  });

  const copyInviteLink = async () => {
    const url = `${window.location.origin}/?room=${encodeURIComponent(roomName)}`;
    await navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const toggleSidebar = (tab: SidebarTab) => {
    setSidebar((prev) => {
      const next = prev === tab ? "none" : tab;
      if (next === "chat") setUnreadCount(0);
      return next;
    });
  };

  return (
    <div className="flex flex-col h-screen w-screen bg-zinc-950 text-zinc-100 overflow-hidden">
      {/* Selective Team / All-Talk Audio Router */}
      <QuizAudioRenderer />

      {/* Toast Notification */}
      {toast && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-xl bg-zinc-800 border border-zinc-700 text-zinc-100 text-xs sm:text-sm font-medium shadow-2xl">
          {toast}
        </div>
      )}

      {/* Top Header */}
      <header className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-zinc-900 border-b border-zinc-800 shrink-0">
        <div className="flex items-center gap-2.5">
          <span className="font-bold text-base tracking-tight text-white">
            Quiz Meet
          </span>
          <span className="px-2.5 py-0.5 text-xs font-medium rounded-full bg-zinc-800 text-zinc-300 border border-zinc-700">
            {roomName}
          </span>
          <span
            className={`px-2.5 py-0.5 text-xs font-semibold rounded-full border ${
              isHost
                ? "bg-purple-500/20 text-purple-300 border-purple-500/30"
                : myTeam === "Unassigned"
                ? "bg-zinc-800 text-zinc-400 border-zinc-700"
                : "bg-indigo-500/20 text-indigo-300 border-indigo-500/30"
            }`}
          >
            {isHost ? "Quiz Host" : myTeam}
          </span>
        </div>

        {/* Live Status Pill */}
        <div className="hidden md:flex items-center gap-2 text-xs">
          {liveSpeakers.length > 0 ? (
            <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-500/20 text-red-300 border border-red-500/30">
              <Megaphone className="w-3.5 h-3.5" />
              <span>
                Answering Live:{" "}
                <strong>
                  {liveSpeakers
                    .map(
                      (p) =>
                        `${p.name || p.identity} (${
                          p.attributes?.team || "Unassigned"
                        })`
                    )
                    .join(", ")}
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
                Copied
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                Invite
              </>
            )}
          </button>
        </div>
      </header>

      {/* Main Content Area + Collapsible Sidebar */}
      <div className="flex flex-1 min-h-0 overflow-hidden relative">
        {/* Stage */}
        <main className="flex-1 min-w-0 min-h-0 p-3 flex flex-col">
          {activeScreenShare && isTrackReference(activeScreenShare) ? (
            <div className="flex flex-col lg:flex-row gap-3 h-full min-h-0">
              {/* Shared Screen Presentation Stage */}
              <div className="flex-1 min-h-0 rounded-xl overflow-hidden bg-black border border-zinc-800 relative flex items-center justify-center">
                <VideoTrack
                  trackRef={activeScreenShare}
                  className="w-full h-full object-contain"
                />
                <div className="absolute top-3 left-3 px-3 py-1 rounded-lg bg-black/75 backdrop-blur text-xs font-medium text-white border border-zinc-700">
                  Screen shared by{" "}
                  {activeScreenShare.participant.name ||
                    activeScreenShare.participant.identity}
                </div>
              </div>

              {/* Participant Strip */}
              <div className="h-32 lg:h-full lg:w-64 shrink-0 overflow-x-auto lg:overflow-y-auto flex lg:flex-col gap-2">
                {cameraTracks.map((trackRef) => (
                  <div
                    key={`${trackRef.participant.identity}-${trackRef.source}`}
                    className="w-44 lg:w-full h-full lg:h-36 shrink-0"
                  >
                    <ParticipantTile trackRef={trackRef} />
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <GridLayout tracks={cameraTracks} style={{ height: "100%" }}>
              <ParticipantTile />
            </GridLayout>
          )}
        </main>

        {/* Sidebar (Chat or Host Panel) */}
        {sidebar !== "none" && (
          <aside className="w-full sm:w-80 md:w-96 shrink-0 h-full absolute sm:static inset-0 z-30">
            {sidebar === "chat" && (
              <ChatPanel
                messages={messages}
                chatLocked={roomMeta.chatLocked}
                isHost={isHost}
                onSendMessage={handleSendMessage}
                onToggleChatLock={handleToggleChatLock}
                onClose={() => setSidebar("none")}
              />
            )}
            {sidebar === "host" && isHost && (
              <HostPanel
                teams={roomMeta.teams}
                participants={participants}
                onCreateTeam={handleCreateTeam}
                onDeleteTeam={handleDeleteTeam}
                onAssignTeam={handleAssignTeam}
                onMuteParticipant={handleMuteParticipant}
                onMuteAll={handleMuteAll}
                onForceTeamMode={handleForceTeamMode}
                onClose={() => setSidebar("none")}
              />
            )}
          </aside>
        )}
      </div>

      {/* Bottom Controls */}
      <footer
        className={`flex flex-wrap items-center justify-center gap-2.5 sm:gap-3 px-3 py-3 border-t shrink-0 transition-colors ${
          !isHost && myMode === "all"
            ? "bg-red-950/40 border-red-800/60"
            : "bg-zinc-900 border-zinc-800"
        }`}
      >
        <TalkModeToggle />

        <div className="flex items-center gap-2">
          {/* Mic Toggle */}
          <button
            type="button"
            onClick={() =>
              localParticipant.setMicrophoneEnabled(!isMicrophoneEnabled)
            }
            className={`p-2.5 rounded-xl border transition-colors ${
              isMicrophoneEnabled
                ? "bg-zinc-800 hover:bg-zinc-700 text-white border-zinc-700"
                : "bg-red-600/20 hover:bg-red-600/30 text-red-400 border-red-500/40"
            }`}
            title={isMicrophoneEnabled ? "Mute Microphone" : "Unmute Microphone"}
          >
            {isMicrophoneEnabled ? (
              <Mic className="w-4 h-4" />
            ) : (
              <MicOff className="w-4 h-4" />
            )}
          </button>

          {/* Camera Toggle */}
          <button
            type="button"
            onClick={() => localParticipant.setCameraEnabled(!isCameraEnabled)}
            className={`p-2.5 rounded-xl border transition-colors ${
              isCameraEnabled
                ? "bg-zinc-800 hover:bg-zinc-700 text-white border-zinc-700"
                : "bg-zinc-800/60 hover:bg-zinc-700 text-zinc-400 border-zinc-700"
            }`}
            title={isCameraEnabled ? "Turn Off Camera" : "Turn On Camera"}
          >
            {isCameraEnabled ? (
              <Video className="w-4 h-4" />
            ) : (
              <VideoOff className="w-4 h-4" />
            )}
          </button>

          {/* Screen Share Toggle */}
          <button
            type="button"
            onClick={() =>
              localParticipant.setScreenShareEnabled(!isScreenShareEnabled, {
                audio: true,
              })
            }
            className={`flex items-center gap-1.5 px-3 py-2.5 rounded-xl border text-xs font-medium transition-colors ${
              isScreenShareEnabled
                ? "bg-indigo-600 hover:bg-indigo-500 text-white border-indigo-400"
                : "bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border-zinc-700"
            }`}
            title="Share Screen (Questions / Slides)"
          >
            <MonitorUp className="w-4 h-4" />
            <span className="hidden sm:inline">
              {isScreenShareEnabled ? "Stop Share" : "Share Screen"}
            </span>
          </button>

          {/* Chat Toggle */}
          <button
            type="button"
            onClick={() => toggleSidebar("chat")}
            className={`relative flex items-center gap-1.5 px-3 py-2.5 rounded-xl border text-xs font-medium transition-colors ${
              sidebar === "chat"
                ? "bg-indigo-600 text-white border-indigo-400"
                : "bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border-zinc-700"
            }`}
            title="Meeting Chat"
          >
            <MessageSquare className="w-4 h-4" />
            <span className="hidden sm:inline">Chat</span>
            {unreadCount > 0 && sidebar !== "chat" && (
              <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center">
                {unreadCount}
              </span>
            )}
          </button>

          {/* Host Controls Toggle (Host Only) */}
          {isHost && (
            <button
              type="button"
              onClick={() => toggleSidebar("host")}
              className={`flex items-center gap-1.5 px-3 py-2.5 rounded-xl border text-xs font-medium transition-colors ${
                sidebar === "host"
                  ? "bg-purple-600 text-white border-purple-400"
                  : "bg-zinc-800 hover:bg-zinc-700 text-purple-300 border-purple-500/40"
              }`}
              title="Host Controls (Teams & Muting)"
            >
              <Shield className="w-4 h-4" />
              <span className="hidden sm:inline">Host Panel</span>
            </button>
          )}

          {/* Leave Room */}
          <button
            type="button"
            onClick={() => room.disconnect()}
            className="flex items-center gap-1.5 px-3 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-semibold transition-colors"
            title="Leave Meeting"
          >
            <LogOut className="w-4 h-4" />
            <span className="hidden sm:inline">Leave</span>
          </button>
        </div>
      </footer>
    </div>
  );
}
