import { act, renderHook, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { useConsultViewModel } from "./useConsultViewModel.js";

const SLEEP = {
  id: "c-sleep",
  title: "Better Sleep Routine",
  preview: "I keep waking at 3am",
  status: "ended",
  last_message_at: "2026-12-19T10:00:00Z",
  message_count: 4,
};
const ACIDITY = {
  id: "c-acid",
  title: null,
  preview: "What helps acidity?",
  status: "active",
  last_message_at: "2026-12-20T10:00:00Z",
  message_count: 2,
};

function setup(overrides = {}) {
  let saved = overrides.saved ?? null;
  const deps = {
    sendChatMessage: vi.fn().mockResolvedValue({
      conversation_id: "c-new",
      response_text: "Try warm water.",
    }),
    listConversations: vi.fn().mockResolvedValue([ACIDITY, SLEEP]),
    getConversationMessages: vi.fn().mockImplementation(async (id) => ({
      conversation_id: id,
      messages:
        id === "c-sleep"
          ? [
              { role: "user", text: "I keep waking at 3am" },
              { role: "assistant", text: "Try a warm oil foot massage." },
            ]
          : [{ role: "user", text: "What helps acidity?" }],
    })),
    endSession: vi.fn().mockResolvedValue({ status: "ended" }),
    deleteConversation: vi.fn().mockResolvedValue(undefined),
    getSavedConversationId: () => saved,
    saveConversationId: (id) => {
      saved = id;
    },
    titlePollDelaysMs: [15],
    ...overrides.deps,
  };
  const hook = renderHook((props) => useConsultViewModel({ userId: "u-1", ...deps, ...props }));
  return { deps, hook, getSaved: () => saved };
}

describe("useConsultViewModel", () => {
  it("loads the sidebar and starts on a blank chat when nothing was open", async () => {
    const { hook, deps } = setup();
    await waitFor(() => expect(hook.result.current.conversations).toHaveLength(2));

    expect(hook.result.current.activeId).toBeNull();
    expect(hook.result.current.messages).toEqual([]);
    expect(deps.getConversationMessages).not.toHaveBeenCalled();
  });

  it("restores the chat that was open, so leaving the tab and coming back loses nothing", async () => {
    const { hook, deps } = setup({ saved: "c-sleep" });

    await waitFor(() => expect(hook.result.current.messages).toHaveLength(2));
    expect(hook.result.current.activeId).toBe("c-sleep");
    expect(hook.result.current.messages[1].text).toBe("Try a warm oil foot massage.");

    // The original bug: unmounting (switching hub tabs) used to end the conversation.
    hook.unmount();
    expect(deps.endSession).not.toHaveBeenCalled();

    const again = renderHook(() => useConsultViewModel({ userId: "u-1", ...deps }));
    await waitFor(() => expect(again.result.current.messages).toHaveLength(2));
    expect(again.result.current.activeId).toBe("c-sleep");
  });

  it("starts a new conversation explicitly and adopts the id the server returns", async () => {
    const { hook, deps, getSaved } = setup();
    await waitFor(() => expect(hook.result.current.conversations).toHaveLength(2));

    act(() => hook.result.current.setInput("any sleep tips?"));
    await act(async () => {
      await hook.result.current.send();
    });

    expect(deps.sendChatMessage).toHaveBeenCalledWith(
      "any sleep tips?",
      expect.objectContaining({ conversationId: null })
    );
    await waitFor(() => expect(hook.result.current.activeId).toBe("c-new"));
    expect(hook.result.current.messages.map((m) => m.role)).toEqual(["user", "assistant"]);
    expect(getSaved()).toBe("c-new");
    // Sidebar is refreshed so the new chat appears.
    await waitFor(() => expect(deps.listConversations.mock.calls.length).toBeGreaterThan(1));
  });

  it("keeps sending into the same conversation on follow-ups", async () => {
    const { hook, deps } = setup({ saved: "c-sleep" });
    await waitFor(() => expect(hook.result.current.messages).toHaveLength(2));

    act(() => hook.result.current.setInput("and what about oils?"));
    await act(async () => {
      await hook.result.current.send();
    });

    expect(deps.sendChatMessage).toHaveBeenCalledWith(
      "and what about oils?",
      expect.objectContaining({ conversationId: "c-sleep" })
    );
  });

  it("switching to another chat summarizes the one you left and loads the other", async () => {
    const { hook, deps, getSaved } = setup({ saved: "c-sleep" });
    await waitFor(() => expect(hook.result.current.messages).toHaveLength(2));

    act(() => hook.result.current.openConversation("c-acid"));

    expect(deps.endSession).toHaveBeenCalledWith("c-sleep");
    await waitFor(() => expect(hook.result.current.activeId).toBe("c-acid"));
    await waitFor(() => expect(hook.result.current.messages).toHaveLength(1));
    expect(getSaved()).toBe("c-acid");
  });

  it("New chat clears the screen, ends the previous chat, and forgets the saved id", async () => {
    const { hook, deps, getSaved } = setup({ saved: "c-sleep" });
    await waitFor(() => expect(hook.result.current.messages).toHaveLength(2));

    act(() => hook.result.current.newChat());

    expect(deps.endSession).toHaveBeenCalledWith("c-sleep");
    expect(hook.result.current.activeId).toBeNull();
    expect(hook.result.current.messages).toEqual([]);
    expect(getSaved()).toBeNull();
  });

  it("New chat on an already-blank chat does nothing", async () => {
    const { hook, deps } = setup();
    await waitFor(() => expect(hook.result.current.conversations).toHaveLength(2));

    act(() => hook.result.current.newChat());

    expect(deps.endSession).not.toHaveBeenCalled();
  });

  it("does not drop a reply into the wrong chat if you switch while it is in flight", async () => {
    let resolveSend;
    const sendChatMessage = vi.fn().mockReturnValue(new Promise((r) => (resolveSend = r)));
    const { hook } = setup({ saved: "c-sleep", deps: { sendChatMessage } });
    await waitFor(() => expect(hook.result.current.messages).toHaveLength(2));

    act(() => hook.result.current.setInput("slow question"));
    act(() => {
      void hook.result.current.send();
    });
    act(() => hook.result.current.openConversation("c-acid"));
    await waitFor(() => expect(hook.result.current.messages).toHaveLength(1));

    await act(async () => {
      resolveSend({ conversation_id: "c-sleep", response_text: "late answer" });
    });

    expect(hook.result.current.activeId).toBe("c-acid");
    expect(hook.result.current.messages.map((m) => m.text)).toEqual(["What helps acidity?"]);
    expect(hook.result.current.loading).toBe(false);
  });

  it("falls back to a blank chat when the saved conversation no longer exists", async () => {
    const notFound = Object.assign(new Error("not found"), { status: 404 });
    const { hook, getSaved } = setup({
      saved: "c-gone",
      deps: { getConversationMessages: vi.fn().mockRejectedValue(notFound) },
    });

    await waitFor(() => expect(hook.result.current.conversationsLoading).toBe(false));
    await waitFor(() => expect(hook.result.current.activeId).toBeNull());
    expect(getSaved()).toBeNull();
    expect(hook.result.current.error).toBeNull();
  });

  it("restores the draft and shows the error when sending fails", async () => {
    const { hook } = setup({
      deps: { sendChatMessage: vi.fn().mockRejectedValue(new Error("Chat failed")) },
    });
    await waitFor(() => expect(hook.result.current.conversations).toHaveLength(2));

    act(() => hook.result.current.setInput("hello"));
    await act(async () => {
      await hook.result.current.send();
    });

    expect(hook.result.current.error).toBe("Chat failed");
    expect(hook.result.current.input).toBe("hello");
    expect(hook.result.current.messages).toEqual([]);
  });

  it("re-checks the list until the AI title shows up", async () => {
    const titled = { ...ACIDITY, title: "Soothing Acidity Naturally" };
    const listConversations = vi
      .fn()
      .mockResolvedValueOnce([ACIDITY]) // initial load: still untitled
      .mockResolvedValue([titled]); // after the poll delay
    const { hook } = setup({ deps: { listConversations } });

    await waitFor(() =>
      expect(hook.result.current.conversations[0]?.title).toBe("Soothing Acidity Naturally")
    );
    expect(listConversations).toHaveBeenCalledTimes(2);
  });

  it("deleting a chat you are not in removes it from the list and leaves your chat alone", async () => {
    const { hook, deps } = setup({ saved: "c-sleep" });
    await waitFor(() => expect(hook.result.current.messages).toHaveLength(2));

    await act(async () => {
      await hook.result.current.removeConversation("c-acid");
    });

    expect(deps.deleteConversation).toHaveBeenCalledWith("c-acid");
    expect(hook.result.current.conversations.map((c) => c.id)).toEqual(["c-sleep"]);
    expect(hook.result.current.activeId).toBe("c-sleep");
    expect(hook.result.current.messages).toHaveLength(2);
  });

  it("deleting the open chat drops you on a blank chat without summarizing it", async () => {
    const { hook, deps, getSaved } = setup({ saved: "c-sleep" });
    await waitFor(() => expect(hook.result.current.messages).toHaveLength(2));

    await act(async () => {
      await hook.result.current.removeConversation("c-sleep");
    });

    expect(hook.result.current.activeId).toBeNull();
    expect(hook.result.current.messages).toEqual([]);
    expect(hook.result.current.conversations.map((c) => c.id)).toEqual(["c-acid"]);
    expect(getSaved()).toBeNull();
    expect(deps.endSession).not.toHaveBeenCalled(); // it is being erased, not archived
  });

  it("keeps the chat and shows an error if the delete fails", async () => {
    const { hook } = setup({
      saved: "c-sleep",
      deps: { deleteConversation: vi.fn().mockRejectedValue(new Error("Request failed (500)")) },
    });
    await waitFor(() => expect(hook.result.current.messages).toHaveLength(2));

    await act(async () => {
      await hook.result.current.removeConversation("c-sleep");
    });

    expect(hook.result.current.conversations).toHaveLength(2);
    expect(hook.result.current.activeId).toBe("c-sleep");
    expect(hook.result.current.messages).toHaveLength(2);
    expect(hook.result.current.error).toBe("Request failed (500)");
    expect(hook.result.current.deletingId).toBeNull();
  });
});
