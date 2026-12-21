import { describe, expect, it } from "vitest";

import {
  conversationLabel,
  formatChatWhen,
  isAwaitingTitle,
  toUiMessages,
} from "./conversationList.js";

describe("conversationLabel", () => {
  it("prefers the AI title", () => {
    expect(conversationLabel({ title: "  Better Sleep Routine ", preview: "I keep waking" })).toBe(
      "Better Sleep Routine"
    );
  });

  it("falls back to a trimmed preview while the title is pending", () => {
    const preview = "I keep waking up at 3am and cannot fall back asleep at all";
    const label = conversationLabel({ title: null, preview });
    expect(label.endsWith("…")).toBe(true);
    expect(label.length).toBeLessThanOrEqual(41);
    expect(conversationLabel({ title: null, preview: "short one" })).toBe("short one");
  });

  it("never returns an empty label", () => {
    expect(conversationLabel({ title: "", preview: "  " })).toBe("New chat");
    expect(conversationLabel({})).toBe("New chat");
  });
});

describe("isAwaitingTitle", () => {
  it("is true only for untitled chats with a full exchange", () => {
    expect(isAwaitingTitle({ title: null, message_count: 2 })).toBe(true);
    expect(isAwaitingTitle({ title: null, message_count: 1 })).toBe(false);
    expect(isAwaitingTitle({ title: "Sleep", message_count: 4 })).toBe(false);
  });
});

describe("formatChatWhen", () => {
  const now = new Date(2026, 11, 20, 15, 0); // Dec 20, 2026 local

  it("labels today and yesterday", () => {
    expect(formatChatWhen(new Date(2026, 11, 20, 1, 0).toISOString(), now)).toBe("Today");
    expect(formatChatWhen(new Date(2026, 11, 19, 23, 0).toISOString(), now)).toBe("Yesterday");
  });

  it("uses a weekday within a week and a short date beyond", () => {
    expect(formatChatWhen(new Date(2026, 11, 16, 9, 0).toISOString(), now)).toMatch(/day$/);
    expect(formatChatWhen(new Date(2026, 10, 2, 9, 0).toISOString(), now)).toMatch(/Nov/);
  });

  it("is empty for missing or invalid input", () => {
    expect(formatChatWhen(null, now)).toBe("");
    expect(formatChatWhen("nope", now)).toBe("");
  });
});

describe("toUiMessages", () => {
  it("keeps role and text and drops anything unexpected", () => {
    expect(
      toUiMessages([
        { id: "1", role: "user", text: "hi", timestamp: "x" },
        { id: "2", role: "assistant", text: "hello" },
        { id: "3", role: "system", text: "ignore" },
      ])
    ).toEqual([
      { role: "user", text: "hi" },
      { role: "assistant", text: "hello" },
    ]);
    expect(toUiMessages(undefined)).toEqual([]);
  });
});
