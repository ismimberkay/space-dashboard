import { describe, expect, it } from "vitest";
import { latestUserMessage } from "../utils/chatHistory";
import type { ChatMessage } from "../types";

describe("latestUserMessage", () => {
  it("returns the last user question even when an assistant response follows", () => {
    const messages: ChatMessage[] = [
      { id: "u1", role: "user", content: "ISS ne zaman?", createdAt: 1 },
      { id: "a1", role: "assistant", content: "Bu akşam.", createdAt: 2 },
      { id: "u2", role: "user", content: "En yüksek açı kaç?", createdAt: 3 },
      { id: "a2", role: "assistant", content: "58°.", createdAt: 4 }
    ];

    expect(latestUserMessage(messages)?.content).toBe("En yüksek açı kaç?");
  });

  it("returns undefined when there are no user questions", () => {
    expect(latestUserMessage([
      { id: "a1", role: "assistant", content: "Merhaba.", createdAt: 1 }
    ])).toBeUndefined();
  });
});
