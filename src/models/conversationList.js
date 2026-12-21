/**
 * Pure helpers for the chat sidebar. No React, no I/O.
 */

const PREVIEW_LABEL_CHARS = 40;

/**
 * Sidebar label: the AI-written title, falling back to the start of the first message
 * while the title is still being generated.
 *
 * @param {{ title?: string | null, preview?: string | null }} conversation
 * @returns {string}
 */
export function conversationLabel(conversation) {
  const title = conversation?.title?.trim();
  if (title) return title;
  const preview = conversation?.preview?.replace(/\s+/g, " ").trim();
  if (preview) {
    return preview.length > PREVIEW_LABEL_CHARS
      ? `${preview.slice(0, PREVIEW_LABEL_CHARS).trimEnd()}…`
      : preview;
  }
  return "New chat";
}

/**
 * True while a chat that has had a full exchange is still waiting for its AI title.
 *
 * @param {{ title?: string | null, message_count?: number }} conversation
 */
export function isAwaitingTitle(conversation) {
  return !conversation?.title?.trim() && (conversation?.message_count ?? 0) >= 2;
}

/**
 * Compact "when" label for a sidebar row: Today / Yesterday / weekday / "Dec 14".
 *
 * @param {string | null | undefined} iso
 * @param {Date} [now]
 * @returns {string}
 */
export function formatChatWhen(iso, now = new Date()) {
  if (!iso) return "";
  const then = new Date(iso);
  if (Number.isNaN(then.getTime())) return "";

  const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const days = Math.round((startOfDay(now) - startOfDay(then)) / 86_400_000);

  if (days <= 0) return "Today";
  if (days === 1) return "Yesterday";
  if (days < 7) return then.toLocaleDateString(undefined, { weekday: "long" });
  return then.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

/**
 * Map the API transcript to the shape the chat view renders.
 *
 * @param {Array<{ role: string, text: string }>} apiMessages
 * @returns {Array<{ role: "user" | "assistant", text: string }>}
 */
export function toUiMessages(apiMessages) {
  return (apiMessages ?? [])
    .filter((m) => m && (m.role === "user" || m.role === "assistant"))
    .map((m) => ({ role: m.role, text: m.text ?? "" }));
}
