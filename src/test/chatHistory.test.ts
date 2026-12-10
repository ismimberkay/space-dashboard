import { describe, expect, it } from "vitest";
import { maxStoredMessages, parseChatHistory, trimHistory } from "../utils/chatHistory";
import type { ChatMessage } from "../types";

function message(id: string, role: ChatMessage["role"] = "user"): ChatMessage {
  return { id, role, content: `content-${id}`, createdAt: 1000 };
}

describe("parseChatHistory", () => {
  it("returns an empty array for null or invalid JSON", () => {
    expect(parseChatHistory(null)).toEqual([]);
    expect(parseChatHistory("{not json")).toEqual([]);
    expect(parseChatHistory('{"a":1}')).toEqual([]);
  });

  it("drops malformed entries", () => {
    const raw = JSON.stringify([
      message("good"),
      { id: "bad", role: "system", content: "x", createdAt: 1 },
      { id: 5, role: "user", content: "x", createdAt: 1 }
    ]);
    const parsed = parseChatHistory(raw);
    expect(parsed).toHaveLength(1);
    expect(parsed[0]?.id).toBe("good");
  });

  it("keeps only the most recent messages", () => {
    const many = Array.from({ length: 30 }, (_, index) => message(`m-${index}`));
    const parsed = parseChatHistory(JSON.stringify(many));
    expect(parsed).toHaveLength(maxStoredMessages);
    expect(parsed[0]?.id).toBe("m-10");
    expect(parsed[parsed.length - 1]?.id).toBe("m-29");
  });
});

describe("trimHistory", () => {
  it("caps the stored history length", () => {
    const many = Array.from({ length: 25 }, (_, index) => message(`m-${index}`));
    expect(trimHistory(many)).toHaveLength(maxStoredMessages);
  });
});
