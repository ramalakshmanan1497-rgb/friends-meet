export interface QuizRoomMetadata {
  teams: string[];
  chatLocked: boolean;
}

export const DEFAULT_ROOM_METADATA: QuizRoomMetadata = {
  teams: ["Team 1", "Team 2"],
  chatLocked: false,
};

export function parseRoomMetadata(raw?: string): QuizRoomMetadata {
  if (!raw) return DEFAULT_ROOM_METADATA;
  try {
    const parsed = JSON.parse(raw);
    return {
      teams: Array.isArray(parsed.teams) ? parsed.teams : DEFAULT_ROOM_METADATA.teams,
      chatLocked: Boolean(parsed.chatLocked),
    };
  } catch {
    return DEFAULT_ROOM_METADATA;
  }
}

export interface ChatMessage {
  id: string;
  senderIdentity: string;
  senderName: string;
  senderTeam: string;
  isHost: boolean;
  text: string;
  timestamp: number;
}

export type HostControlPayload =
  | {
      type: "HOST_MUTE";
      targetIdentity: string; // specific identity or "ALL"
      muted: boolean;
    }
  | {
      type: "HOST_FORCE_TEAM_MODE";
      targetIdentity: string;
    };

export const CHAT_TOPIC = "quiz-chat";
export const CONTROL_TOPIC = "quiz-control";
