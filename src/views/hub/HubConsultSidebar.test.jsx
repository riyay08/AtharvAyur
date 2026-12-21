import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { HubConsultSidebar } from "./HubConsultSidebar.jsx";

const CHATS = [
  { id: "a", title: "Better Sleep Routine", preview: "x", last_message_at: "2026-12-20T10:00:00Z" },
  { id: "b", title: null, preview: "What helps acidity?", last_message_at: "2026-12-19T10:00:00Z" },
];

function setup(props = {}) {
  const handlers = { onSelect: vi.fn(), onNewChat: vi.fn(), onDelete: vi.fn().mockResolvedValue(undefined) };
  render(<HubConsultSidebar conversations={CHATS} activeId="a" {...handlers} {...props} />);
  return handlers;
}

describe("HubConsultSidebar", () => {
  it("shows titles, falls back to the preview, and wires select / new chat", () => {
    const h = setup();
    expect(screen.getByText("Better Sleep Routine")).toBeTruthy();
    expect(screen.getByText("What helps acidity?")).toBeTruthy();

    fireEvent.click(screen.getByText("What helps acidity?"));
    expect(h.onSelect).toHaveBeenCalledWith("b");
    fireEvent.click(screen.getByRole("button", { name: /new chat/i }));
    expect(h.onNewChat).toHaveBeenCalled();
  });

  it("asks for confirmation before deleting, and only then deletes", async () => {
    const h = setup();

    fireEvent.click(screen.getByRole("button", { name: "Delete chat: Better Sleep Routine" }));
    expect(h.onDelete).not.toHaveBeenCalled(); // not yet — confirm first
    expect(screen.getByText("Delete this chat?")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Delete" }));
    await screen.findByRole("button", { name: "Delete chat: Better Sleep Routine" });
    expect(h.onDelete).toHaveBeenCalledTimes(1);
    expect(h.onDelete).toHaveBeenCalledWith("a");
  });

  it("cancel (button or Escape) backs out without deleting", () => {
    const h = setup();

    fireEvent.click(screen.getByRole("button", { name: "Delete chat: What helps acidity?" }));
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(screen.queryByText("Delete this chat?")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Delete chat: What helps acidity?" }));
    fireEvent.keyDown(screen.getByRole("alertdialog"), { key: "Escape" });
    expect(screen.queryByText("Delete this chat?")).toBeNull();
    expect(h.onDelete).not.toHaveBeenCalled();
  });

  it("shows an empty state when there are no chats", () => {
    setup({ conversations: [], activeId: null });
    expect(screen.getByText(/your conversations will appear here/i)).toBeTruthy();
  });
});
