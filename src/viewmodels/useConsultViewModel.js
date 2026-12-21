import { useCallback, useEffect, useRef, useState } from "react";

import { isAwaitingTitle, toUiMessages } from "../models/conversationList.js";
import {
  clearActiveConversationId,
  deleteConversation as deleteConversationApi,
  endSession as endSessionApi,
  getActiveConversationId,
  getConversationMessages as getConversationMessagesApi,
  listConversations as listConversationsApi,
  sendChatMessage as sendChatMessageApi,
  setActiveConversationId,
} from "../services/chatService.js";

/** The AI title is written in the background after the first reply; re-check the list a few times. */
const DEFAULT_TITLE_POLL_DELAYS_MS = [2500, 6000, 12000];

/**
 * ViewModel for the hub's Consult tab: a persistent chat with a sidebar of past conversations.
 *
 * Conversations live on the server, so leaving the tab never loses anything — remounting reloads
 * the list and reopens the chat the user was in. A chat is only "ended" (summarized into memory)
 * when the user moves on to a different one.
 *
 * @param {{
 *   userId: string | null,
 *   latitude?: number | null,
 *   longitude?: number | null,
 *   sendChatMessage?: typeof sendChatMessageApi,
 *   listConversations?: typeof listConversationsApi,
 *   getConversationMessages?: typeof getConversationMessagesApi,
 *   endSession?: typeof endSessionApi,
 *   deleteConversation?: typeof deleteConversationApi,
 *   getSavedConversationId?: () => string | null,
 *   saveConversationId?: (id: string | null) => void,
 *   titlePollDelaysMs?: number[],
 * }} params
 */
export function useConsultViewModel({
  userId,
  latitude,
  longitude,
  sendChatMessage = sendChatMessageApi,
  listConversations = listConversationsApi,
  getConversationMessages = getConversationMessagesApi,
  endSession = endSessionApi,
  deleteConversation = deleteConversationApi,
  getSavedConversationId = getActiveConversationId,
  saveConversationId = (id) => (id ? setActiveConversationId(id) : clearActiveConversationId()),
  titlePollDelaysMs = DEFAULT_TITLE_POLL_DELAYS_MS,
}) {
  const [conversations, setConversations] = useState(/** @type {any[]} */ ([]));
  const [conversationsLoading, setConversationsLoading] = useState(true);
  const [activeId, setActiveId] = useState(/** @type {string | null} */ (null));
  const [messages, setMessages] = useState(/** @type {any[]} */ ([]));
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(/** @type {string | null} */ (null));
  const [deletingId, setDeletingId] = useState(/** @type {string | null} */ (null));

  // Refs mirror state that async callbacks need to read at their *current* value.
  const activeIdRef = useRef(/** @type {string | null} */ (null));
  const messagesRef = useRef(/** @type {any[]} */ ([]));
  messagesRef.current = messages;
  // Bumped whenever the visible chat changes. An in-flight request that finishes after the
  // user has moved to another chat must not write into the wrong conversation.
  const viewRef = useRef(0);
  const pollTimersRef = useRef(/** @type {ReturnType<typeof setTimeout>[]} */ ([]));

  const stopTitlePolling = useCallback(() => {
    pollTimersRef.current.forEach(clearTimeout);
    pollTimersRef.current = [];
  }, []);

  const refreshList = useCallback(async () => {
    try {
      const list = await listConversations();
      setConversations(list);
      return list;
    } catch {
      return null; // The sidebar is non-critical; the chat itself still works.
    }
  }, [listConversations]);

  const startTitlePolling = useCallback(() => {
    stopTitlePolling();
    pollTimersRef.current = titlePollDelaysMs.map((delay) =>
      setTimeout(async () => {
        const list = await refreshList();
        if (list && !list.some(isAwaitingTitle)) stopTitlePolling();
      }, delay)
    );
  }, [refreshList, stopTitlePolling, titlePollDelaysMs]);

  const refreshListAndWatchTitles = useCallback(async () => {
    const list = await refreshList();
    if (list?.some(isAwaitingTitle)) startTitlePolling();
    return list;
  }, [refreshList, startTitlePolling]);

  /** Re-point the saved "open chat" at what is actually on screen (the service layer overwrites it). */
  const syncSaved = useCallback(() => {
    saveConversationId(activeIdRef.current);
  }, [saveConversationId]);

  /** Summarize the chat being left (best effort) — only if there was anything in it. */
  const leaveCurrent = useCallback(() => {
    const id = activeIdRef.current;
    if (id && messagesRef.current.length > 0) {
      void Promise.resolve(endSession(id)).catch(() => {
        /* Janitor scheduling is best-effort when leaving a chat */
      });
    }
  }, [endSession]);

  const showNewChat = useCallback(() => {
    viewRef.current += 1;
    activeIdRef.current = null;
    setActiveId(null);
    setMessages([]);
    setMessagesLoading(false);
    setLoading(false);
    setError(null);
    saveConversationId(null);
  }, [saveConversationId]);

  const showConversation = useCallback(
    async (/** @type {string} */ id) => {
      const token = ++viewRef.current;
      activeIdRef.current = id;
      setActiveId(id);
      saveConversationId(id);
      setMessages([]);
      setMessagesLoading(true);
      setLoading(false);
      setError(null);
      try {
        const data = await getConversationMessages(id);
        if (token !== viewRef.current) return;
        setMessages(toUiMessages(data?.messages));
      } catch (e) {
        if (token !== viewRef.current) return;
        const status = e && typeof e === "object" && "status" in e ? e.status : undefined;
        if (status === 404) {
          showNewChat(); // The chat no longer exists (or isn't ours) — fall back to a fresh one.
          void refreshList();
        } else {
          setError(e instanceof Error ? e.message : "Could not load this conversation");
        }
      } finally {
        if (token === viewRef.current) setMessagesLoading(false);
      }
    },
    [getConversationMessages, refreshList, saveConversationId, showNewChat]
  );

  // Load the sidebar, then reopen the chat the user was in (this is what makes switching hub
  // tabs lossless: the tab remounts, and everything comes back from the server).
  useEffect(() => {
    if (!userId) return undefined;
    let cancelled = false;
    setConversationsLoading(true);
    (async () => {
      const list = await refreshList();
      if (cancelled) return;
      setConversationsLoading(false);
      if (list?.some(isAwaitingTitle)) startTitlePolling();
      const saved = getSavedConversationId();
      if (saved) await showConversation(saved);
    })();
    return () => {
      cancelled = true;
      stopTitlePolling();
    };
    // Intentionally keyed on the user only: re-running on callback identity changes would
    // reset the open chat.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId]);

  const openConversation = useCallback(
    (/** @type {string} */ id) => {
      if (!id || id === activeIdRef.current) return;
      leaveCurrent();
      void showConversation(id);
    },
    [leaveCurrent, showConversation]
  );

  const newChat = useCallback(() => {
    if (activeIdRef.current === null && messagesRef.current.length === 0) {
      setInput("");
      return; // Already looking at a blank chat.
    }
    leaveCurrent();
    showNewChat();
    setInput("");
  }, [leaveCurrent, showNewChat]);

  /**
   * Delete a chat for good. The server call comes first: if it fails the chat stays exactly where it
   * was. Deleting the chat you are in drops you onto a blank one (and skips summarizing it — it is
   * being erased, not archived).
   */
  const removeConversation = useCallback(
    async (/** @type {string} */ id) => {
      if (!id || deletingId) return;
      setDeletingId(id);
      try {
        await deleteConversation(id);
        setConversations((list) => list.filter((c) => c.id !== id));
        if (activeIdRef.current === id) {
          showNewChat();
          setInput("");
        }
      } catch (e) {
        setError(e instanceof Error ? e.message : "Could not delete this chat");
      } finally {
        setDeletingId(null);
      }
    },
    [deleteConversation, deletingId, showNewChat]
  );

  const send = useCallback(async () => {
    const text = input.trim();
    if (!text || !userId || loading || messagesLoading) return;
    setError(null);
    setInput("");
    setMessages((m) => [...m, { role: "user", text }]);
    setLoading(true);

    const token = viewRef.current;
    const conversationId = activeIdRef.current;
    try {
      const options = {
        // Explicit (even when null = "start a new chat") so the service never guesses from storage.
        conversationId,
        ...(typeof latitude === "number" && typeof longitude === "number"
          ? { latitude, longitude }
          : {}),
      };
      const data = await sendChatMessage(text, options);

      if (token === viewRef.current) {
        const newId = data?.conversation_id ?? conversationId;
        if (newId && newId !== activeIdRef.current) {
          activeIdRef.current = newId;
          setActiveId(newId);
        }
        const assistantMsg = data.blocked
          ? {
              role: "assistant",
              text: data.response_text || data.reply || "This message could not be processed.",
              blocked: true,
              safetyReason: data.safety_reason,
              matchedTerms: data.matched_terms,
            }
          : {
              role: "assistant",
              text: data.response_text || data.reply || "",
              citations: data.citations || [],
              webSearchQueries: data.web_search_queries || [],
              modelSafety: data.blocked_by_model_safety,
            };
        setMessages((m) => [...m, assistantMsg]);
      }
      syncSaved();
      void refreshListAndWatchTitles();
    } catch (e) {
      if (token === viewRef.current) {
        setError(e instanceof Error ? e.message : "Chat failed");
        setMessages((m) => m.slice(0, -1));
        setInput(text);
      }
    } finally {
      if (token === viewRef.current) setLoading(false);
    }
  }, [
    input,
    userId,
    loading,
    messagesLoading,
    latitude,
    longitude,
    sendChatMessage,
    syncSaved,
    refreshListAndWatchTitles,
  ]);

  return {
    conversations,
    conversationsLoading,
    activeId,
    messages,
    messagesLoading,
    input,
    loading,
    error,
    setInput,
    send,
    newChat,
    openConversation,
    removeConversation,
    deletingId,
  };
}
