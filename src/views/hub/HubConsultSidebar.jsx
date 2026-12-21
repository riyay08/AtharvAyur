import { useState } from "react";
import { MessageSquarePlus, Trash2 } from "lucide-react";

import { conversationLabel, formatChatWhen } from "../../models/conversationList.js";
import { Glass } from "./HubGlass.jsx";

/**
 * Past chats for the Consult tab: "New chat" on top, then every conversation (AI-titled),
 * most recently active first. Each row can be deleted after an inline confirmation.
 * Pure presentation — all state lives in useConsultViewModel.
 *
 * @param {{
 *   conversations: Array<{ id: string, title: string | null, preview: string | null, last_message_at: string | null }>,
 *   activeId: string | null,
 *   loading?: boolean,
 *   deletingId?: string | null,
 *   onSelect: (id: string) => void,
 *   onNewChat: () => void,
 *   onDelete: (id: string) => void | Promise<void>,
 *   className?: string,
 * }} props
 */
export function HubConsultSidebar({
  conversations,
  activeId,
  loading = false,
  deletingId = null,
  onSelect,
  onNewChat,
  onDelete,
  className = "",
}) {
  // Which row is asking "Delete this chat?" (one at a time).
  const [confirmingId, setConfirmingId] = useState(/** @type {string | null} */ (null));

  const confirmDelete = async (id) => {
    await onDelete(id);
    setConfirmingId(null);
  };

  return (
    <Glass as="aside" aria-label="Your conversations" className={`flex flex-col overflow-hidden ${className}`}>
      <div className="p-3 border-b border-white/8">
        <button
          type="button"
          onClick={onNewChat}
          className="w-full flex items-center justify-center gap-2 rounded-full bg-[var(--bronze)] px-4 py-2.5 text-sm font-medium text-[#EDEAE5] hover:brightness-110"
        >
          <MessageSquarePlus className="w-4 h-4" aria-hidden="true" />
          New chat
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto pf-scrollbar p-2" aria-label="Chat history">
        {loading && conversations.length === 0 ? (
          <p className="px-3 py-4 text-xs text-[var(--ivory)]/50">Loading your chats…</p>
        ) : conversations.length === 0 ? (
          <p className="px-3 py-4 text-xs leading-relaxed text-[var(--ivory)]/50">
            Your conversations will appear here. Each one is saved, so you can come back and pick up
            where you left off.
          </p>
        ) : (
          <ul className="space-y-1">
            {conversations.map((c) => {
              const active = c.id === activeId;
              const label = conversationLabel(c);

              if (confirmingId === c.id) {
                const deleting = deletingId === c.id;
                return (
                  <li key={c.id}>
                    <div
                      role="alertdialog"
                      aria-label={`Delete ${label}?`}
                      onKeyDown={(e) => {
                        if (e.key === "Escape" && !deleting) setConfirmingId(null);
                      }}
                      className="rounded-xl border border-red-300/30 bg-red-500/10 px-3 py-2.5"
                    >
                      <p className="text-sm text-white">Delete this chat?</p>
                      <p className="mt-0.5 truncate text-[11px] text-[var(--ivory)]/60">{label}</p>
                      <p className="mt-1 text-[11px] text-[var(--ivory)]/50">
                        The messages are removed for good.
                      </p>
                      <div className="mt-2 flex gap-2">
                        <button
                          type="button"
                          autoFocus
                          disabled={deleting}
                          onClick={() => confirmDelete(c.id)}
                          className="flex-1 rounded-full bg-red-500/80 px-3 py-1.5 text-xs font-medium text-white hover:bg-red-500 disabled:opacity-60"
                        >
                          {deleting ? "Deleting…" : "Delete"}
                        </button>
                        <button
                          type="button"
                          disabled={deleting}
                          onClick={() => setConfirmingId(null)}
                          className="flex-1 rounded-full border border-white/20 px-3 py-1.5 text-xs text-[var(--ivory)] hover:bg-white/5 disabled:opacity-60"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  </li>
                );
              }

              return (
                <li key={c.id} className="group relative">
                  <button
                    type="button"
                    onClick={() => onSelect(c.id)}
                    aria-current={active ? "true" : undefined}
                    title={label}
                    className={`w-full text-left pl-3 pr-10 py-2.5 rounded-xl transition-colors ${
                      active
                        ? "bg-white/10 border border-[var(--bronze)]/40 text-white"
                        : "border border-transparent text-[var(--ivory)]/85 hover:bg-white/5"
                    }`}
                  >
                    <span className="block truncate text-sm">{label}</span>
                    <span className="block text-[11px] text-[var(--ivory)]/45 mt-0.5">
                      {formatChatWhen(c.last_message_at)}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmingId(c.id)}
                    aria-label={`Delete chat: ${label}`}
                    title="Delete chat"
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-1.5 text-[var(--ivory)]/55 hover:bg-white/10 hover:text-red-200 focus-visible:opacity-100 md:opacity-0 md:group-hover:opacity-100"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </nav>
    </Glass>
  );
}
