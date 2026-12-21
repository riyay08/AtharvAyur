import { request } from "./apiClient.js";
import { ensureSession } from "./sessionService.js";
import {
  clearStoredConversationId,
  getStoredConversationId,
  getStoredUserId,
  setStoredConversationId,
} from "./storage.js";

/** v2 orchestrated chat turn (memory pipeline + session persistence). */
export const CHAT_TURN_PATH = "/api/v1/chat";

/**
 * @deprecated Legacy endpoint — superseded by {@link CHAT_TURN_PATH}. Kept only
 * as a reference while older docs/clients migrate; do not call from app code.
 */
export const LEGACY_CHAT_PATH = "/chat";

/**
 * @returns {string | null}
 */
export function getActiveConversationId() {
  return getStoredConversationId(getStoredUserId());
}

/**
 * @param {string | null | undefined} conversationId
 */
export function setActiveConversationId(conversationId) {
  const userId = getStoredUserId();
  if (!userId) return;
  if (conversationId) {
    setStoredConversationId(userId, conversationId);
  } else {
    clearStoredConversationId(userId);
  }
}

/** Drop the in-memory session id (e.g. after Janitor runs). Does not call the API. */
export function clearActiveConversationId() {
  clearStoredConversationId(getStoredUserId());
}

/**
 * @param {string} message
 * @param {{ latitude?: number, longitude?: number, conversationId?: string | null } | undefined} options
 */
export async function sendChatMessage(message, options) {
  await ensureSession();

  const coords =
    options && typeof options === "object" && !Array.isArray(options) ? options : undefined;
  const latitude = coords?.latitude;
  const longitude = coords?.longitude;
  const explicitConversationId =
    coords && "conversationId" in coords ? coords.conversationId : undefined;

  let conversationId =
    explicitConversationId !== undefined ? explicitConversationId : getActiveConversationId();

  /** @type {Record<string, unknown>} */
  const buildBody = (convId) => {
    const body = { message };
    if (convId) body.conversation_id = convId;
    if (typeof latitude === "number" && typeof longitude === "number") {
      body.latitude = latitude;
      body.longitude = longitude;
    }
    return body;
  };

  try {
    const data = await postChatTurn(buildBody(conversationId));
    if (data?.conversation_id) {
      setActiveConversationId(data.conversation_id);
    }
    return data;
  } catch (e) {
    const status = e && typeof e === "object" && "status" in e ? e.status : undefined;
    if (status === 404 && conversationId) {
      clearActiveConversationId();
      const data = await postChatTurn(buildBody(null));
      if (data?.conversation_id) {
        setActiveConversationId(data.conversation_id);
      }
      return data;
    }
    throw e;
  }
}

/**
 * End the current (or given) conversation and schedule the Janitor summarizer.
 * Clears the stored conversation id on success or 404 (stale id).
 *
 * @param {string | null | undefined} [conversationId]
 * @returns {Promise<{ conversation_id: string, status: string, summary_pending: boolean } | null>}
 */
export async function endSession(conversationId) {
  const id = conversationId ?? getActiveConversationId();
  if (!id) return null;

  await ensureSession();

  // Only forget the saved "open chat" if it is the one being ended. Ending chat A in the
  // background must not wipe the id of chat B that the user has since opened.
  const clearIfActive = () => {
    if (getActiveConversationId() === id) clearActiveConversationId();
  };

  try {
    const data = await request(
      `/api/v1/conversations/${encodeURIComponent(id)}/end`,
      { method: "POST" }
    );
    clearIfActive();
    return data;
  } catch (e) {
    const status = e && typeof e === "object" && "status" in e ? e.status : undefined;
    if (status === 404) {
      clearIfActive();
      return null;
    }
    throw e;
  }
}

/**
 * The sidebar: the user's chats (those with at least one message), most recently active first.
 * `title` is AI-written and null until generated; `preview` is the first user message.
 *
 * @returns {Promise<Array<{
 *   id: string, title: string | null, preview: string | null, status: string,
 *   created_at: string | null, last_message_at: string | null, message_count: number
 * }>>}
 */
export async function listConversations() {
  await ensureSession();
  const data = await request("/api/v1/conversations");
  return Array.isArray(data?.conversations) ? data.conversations : [];
}

/**
 * Full transcript of one chat, for reopening it where the user left off.
 *
 * @param {string} conversationId
 * @returns {Promise<{ conversation_id: string, title: string | null, status: string,
 *   messages: Array<{ id: string, role: "user" | "assistant", text: string, timestamp: string | null }> }>}
 */
export async function getConversationMessages(conversationId) {
  await ensureSession();
  return request(`/api/v1/conversations/${encodeURIComponent(conversationId)}/messages`);
}

/**
 * End any active session and start fresh on the next message.
 * @returns {Promise<void>}
 */
export async function startNewChatSession() {
  try {
    await endSession();
  } catch {
    clearActiveConversationId();
  }
}

async function postChatTurn(body) {
  return request(CHAT_TURN_PATH, { method: "POST", json: body });
}

/**
 * Permanently delete a chat, its messages, its recap and the facts learned from it.
 * A 404 means it is already gone, which is what the caller wanted.
 *
 * @param {string} conversationId
 * @returns {Promise<void>}
 */
export async function deleteConversation(conversationId) {
  await ensureSession();
  try {
    await request(`/api/v1/conversations/${encodeURIComponent(conversationId)}`, {
      method: "DELETE",
    });
  } catch (e) {
    const status = e && typeof e === "object" && "status" in e ? e.status : undefined;
    if (status !== 404) throw e;
  }
  if (getActiveConversationId() === conversationId) clearActiveConversationId();
}
