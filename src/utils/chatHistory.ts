import type { ChatMessage } from "../types";

export const chatHistoryKey = "space-dashboard.chatHistory.v1";
export const maxStoredMessages = 20;

export function isChatMessage(value: unknown): value is ChatMessage {
  if (!value || typeof value !== "object") return false;
  const record = value as Record<string, unknown>;
  return (
    typeof record.id === "string" &&
    (record.role === "user" || record.role === "assistant") &&
    typeof record.content === "string" &&
    typeof record.createdAt === "number"
  );
}

export function parseChatHistory(raw: string | null): ChatMessage[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isChatMessage).slice(-maxStoredMessages);
  } catch {
    return [];
  }
}

export function trimHistory(messages: ChatMessage[]): ChatMessage[] {
  return messages.slice(-maxStoredMessages);
}

export function latestUserMessage(messages: ChatMessage[]): ChatMessage | undefined {
  return messages.findLast(message => message.role === "user");
}
