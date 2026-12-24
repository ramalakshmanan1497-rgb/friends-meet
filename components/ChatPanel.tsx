"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import { useLocalParticipant } from "@livekit/components-react";
import { Lock, Send, Unlock, X } from "lucide-react";
import { ChatMessage } from "@/lib/types";

interface ChatPanelProps {
  messages: ChatMessage[];
  chatLocked: boolean;
  isHost: boolean;
  onSendMessage: (text: string) => Promise<void>;
  onToggleChatLock: () => Promise<void>;
  onClose: () => void;
}

export function ChatPanel({
  messages,
  chatLocked,
  isHost,
  onSendMessage,
  onToggleChatLock,
  onClose,
}: ChatPanelProps) {
  const { localParticipant } = useLocalParticipant();
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [togglingLock, setTogglingLock] = useState(false);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed || sending || (chatLocked && !isHost)) return;
    setSending(true);
    try {
      await onSendMessage(trimmed);
      setText("");
    } finally {
      setSending(false);
    }
  };

  const handleLockClick = async () => {
    if (togglingLock) return;
    setTogglingLock(true);
    try {
      await onToggleChatLock();
    } finally {
      setTogglingLock(false);
    }
  };

  return (
    <div className="flex flex-col h-full bg-zinc-900 border-l border-zinc-800">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-zinc-800">
        <div className="flex items-center gap-2">
          <h2 className="font-semibold text-sm text-white">Meeting Chat</h2>
          {chatLocked && (
            <span className="px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30">
              Locked
            </span>
          )}
        </div>
        <div className="flex items-center gap-1.5">
          {isHost && (
            <button
              type="button"
              onClick={handleLockClick}
              disabled={togglingLock}
              className={`flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-lg border transition-colors ${
                chatLocked
                  ? "bg-amber-500/20 text-amber-300 border-amber-500/40 hover:bg-amber-500/30"
                  : "bg-zinc-800 text-zinc-200 border-zinc-700 hover:bg-zinc-700"
              }`}
              title={chatLocked ? "Unlock chat for everyone" : "Lock chat for participants"}
            >
              {chatLocked ? (
                <>
                  <Unlock className="w-3.5 h-3.5" />
                  <span>Unlock</span>
                </>
              ) : (
                <>
                  <Lock className="w-3.5 h-3.5" />
                  <span>Lock Chat</span>
                </>
              )}
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors"
            aria-label="Close chat"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {messages.length === 0 ? (
          <div className="text-center text-xs text-zinc-500 mt-10">
            No messages yet. Say hello to the room!
          </div>
        ) : (
          messages.map((msg) => {
            const isMine = msg.senderIdentity === localParticipant.identity;
            return (
              <div
                key={msg.id}
                className={`flex flex-col ${isMine ? "items-end" : "items-start"}`}
              >
                <div className="flex items-center gap-1.5 mb-1 px-1">
                  <span className="text-xs font-medium text-zinc-300">
                    {isMine ? "You" : msg.senderName}
                  </span>
                  <span
                    className={`text-[10px] px-1.5 py-0.5 rounded font-medium ${
                      msg.isHost
                        ? "bg-purple-500/20 text-purple-300"
                        : "bg-zinc-800 text-zinc-400"
                    }`}
                  >
                    {msg.isHost ? "Host" : msg.senderTeam}
                  </span>
                  <span className="text-[10px] text-zinc-500">
                    {new Date(msg.timestamp).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                </div>
                <div
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-sm break-words ${
                    isMine
                      ? "bg-indigo-600 text-white rounded-br-sm"
                      : "bg-zinc-800 text-zinc-100 rounded-bl-sm"
                  }`}
                >
                  {msg.text}
                </div>
              </div>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className="p-3 border-t border-zinc-800 bg-zinc-950/60">
        {chatLocked && !isHost ? (
          <div className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-amber-500/10 border border-amber-500/25 text-amber-300 text-xs">
            <Lock className="w-3.5 h-3.5 shrink-0" />
            <span>Chat has been locked by the Host</span>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex items-center gap-2">
            <input
              type="text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={
                chatLocked && isHost
                  ? "Chat locked (Host can still message)..."
                  : "Type a message..."
              }
              className="flex-1 px-3 py-2 text-sm rounded-xl bg-zinc-900 border border-zinc-800 text-white placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <button
              type="submit"
              disabled={!text.trim() || sending}
              className="p-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white transition-colors"
              aria-label="Send message"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
