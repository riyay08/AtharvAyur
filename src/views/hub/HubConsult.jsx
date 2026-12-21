import { useEffect, useRef, useState } from "react";
import { History, Send } from "lucide-react";

import { useConsultViewModel } from "../../viewmodels/useConsultViewModel.js";
import { Glass } from "./HubGlass.jsx";
import { HubConsultSidebar } from "./HubConsultSidebar.jsx";

const GREETING = {
  role: "assistant",
  text: "Namaste. I'm here to help interpret your logs and suggest small adjustments. What's on your mind today?",
};

/**
 * @param {{ userId?: string | null, latitude?: number | null, longitude?: number | null }} props
 */
export function HubConsult({ userId, latitude, longitude }) {
  const vm = useConsultViewModel({ userId: userId ?? null, latitude, longitude });
  const scrollRef = useRef(/** @type {HTMLDivElement | null} */ (null));
  // On small screens the chat list is a drawer over the conversation.
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // The greeting belongs to a blank chat only — a reopened conversation shows exactly what was said.
  const isBlankChat = vm.activeId === null;
  const messages = isBlankChat ? [GREETING, ...vm.messages] : vm.messages;

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [vm.messages, vm.loading, vm.messagesLoading]);

  const select = (id) => {
    vm.openConversation(id);
    setSidebarOpen(false);
  };
  const startNew = () => {
    vm.newChat();
    setSidebarOpen(false);
  };

  return (
    <div className="max-w-6xl mx-auto px-4 md:px-8 py-8">
      <div className="flex items-center justify-between mb-5">
        <h1 className="font-display text-4xl text-[var(--ivory)]">AI Consult</h1>
        <button
          type="button"
          onClick={() => setSidebarOpen((o) => !o)}
          aria-expanded={sidebarOpen}
          className="md:hidden flex items-center gap-2 rounded-full border border-white/15 px-4 py-2 text-sm text-[var(--ivory)] hover:bg-white/5"
        >
          <History className="w-4 h-4" aria-hidden="true" />
          Chats
        </button>
      </div>

      <div className="relative flex gap-5" style={{ height: "78vh" }}>
        <HubConsultSidebar
          conversations={vm.conversations}
          activeId={vm.activeId}
          loading={vm.conversationsLoading}
          onSelect={select}
          deletingId={vm.deletingId}
          onNewChat={startNew}
          onDelete={vm.removeConversation}
          className={`${sidebarOpen ? "flex" : "hidden"} md:flex absolute md:static z-20 inset-y-0 left-0 w-[85%] max-w-xs md:w-72 md:max-w-none md:flex-shrink-0 backdrop-blur-xl bg-[#161616]/90 md:bg-transparent`}
        />

        <Glass className="flex-1 min-w-0 flex flex-col backdrop-blur-lg overflow-hidden">
          <div ref={scrollRef} className="flex-1 overflow-y-auto pf-scrollbar p-5 space-y-3">
            {vm.messagesLoading ? (
              <p className="text-sm text-[var(--ivory)]/50">Loading conversation…</p>
            ) : (
              messages.map((m, i) => (
                <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                  <div
                    className={`max-w-[75%] px-4 py-2.5 rounded-2xl text-sm leading-relaxed whitespace-pre-wrap ${
                      m.role === "user"
                        ? "bg-[var(--dark-lava)]/70 text-[var(--platinum)] rounded-br-sm"
                        : `liquid-glass text-[var(--ivory)]/90 rounded-bl-sm ${m.blocked ? "border border-amber-400/40" : ""}`
                    }`}
                  >
                    {m.text}
                  </div>
                </div>
              ))
            )}
            {vm.loading && (
              <div className="flex justify-start">
                <div className="liquid-glass px-4 py-2.5 rounded-2xl text-sm text-[var(--ivory)]/50">thinking…</div>
              </div>
            )}
          </div>

          {vm.error ? (
            <p role="status" className="px-5 pb-2 text-xs text-amber-200/90">{vm.error}</p>
          ) : null}

          <div className="p-3 border-t border-white/8">
            <div className="liquid-glass flex items-center gap-2 p-2 rounded-full">
              <input
                value={vm.input}
                onChange={(e) => vm.setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") vm.send();
                }}
                placeholder="Ask about your doshas, diet, or routine…"
                disabled={!userId}
                className="flex-1 bg-transparent outline-none text-sm px-3 text-[var(--ivory)] placeholder:text-[var(--ivory)]/35"
              />
              <button
                type="button"
                onClick={vm.send}
                disabled={vm.loading || vm.messagesLoading || !vm.input.trim() || !userId}
                className="w-9 h-9 rounded-full bg-[var(--bronze)] flex items-center justify-center flex-shrink-0 hover:brightness-110 disabled:opacity-50"
                aria-label="Send message"
              >
                <Send className="w-4 h-4 text-[#EDEAE5]" />
              </button>
            </div>
            <p className="mt-2 px-3 text-center text-[11px] leading-snug text-[var(--ivory)]/45">
              AtharvAyur shares general wellness guidance and cannot diagnose medical conditions. For personal
              medical advice, please consult a qualified clinician.
            </p>
          </div>
        </Glass>
      </div>
    </div>
  );
}
