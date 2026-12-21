import { useEffect, useRef } from "react";
import { Send } from "lucide-react";

import { useHealthChatViewModel } from "../../viewmodels/useHealthChatViewModel.js";
import { Glass } from "./PranaGlass.jsx";

const GREETING = {
  role: "assistant",
  text: "Namaste. I'm here to help interpret your logs and suggest small adjustments. What's on your mind today?",
};

/**
 * @param {{ userId?: string | null, latitude?: number | null, longitude?: number | null }} props
 */
export function PranaConsult({ userId, latitude, longitude }) {
  const vm = useHealthChatViewModel({ userId: userId ?? null, latitude, longitude });
  const scrollRef = useRef(/** @type {HTMLDivElement | null} */ (null));

  const messages = [GREETING, ...vm.messages];

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [vm.messages, vm.loading]);

  return (
    <div className="max-w-6xl mx-auto px-4 md:px-8 py-8">
      <h1 className="font-display text-4xl text-[var(--ivory)] mb-5">AI Consult</h1>
      {/* Past Sessions sidebar intentionally deferred (no backend list endpoint yet). */}
      <div className="flex gap-5" style={{ height: "78vh" }}>
        <Glass className="flex-1 flex flex-col backdrop-blur-lg overflow-hidden">
          <div ref={scrollRef} className="flex-1 overflow-y-auto pf-scrollbar p-5 space-y-3">
            {messages.map((m, i) => (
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
            ))}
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
                disabled={vm.loading || !vm.input.trim() || !userId}
                className="w-9 h-9 rounded-full bg-[var(--bronze)] flex items-center justify-center flex-shrink-0 hover:brightness-110 disabled:opacity-50"
                aria-label="Send message"
              >
                <Send className="w-4 h-4 text-[#EDEAE5]" />
              </button>
            </div>
          </div>
        </Glass>
      </div>
    </div>
  );
}
