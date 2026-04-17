import { useCallback, useEffect, useState } from "react";
import { Send, ArrowDownLeft, ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getMessages, addMessage } from "@/lib/actions";
import type { Message } from "@/lib/types";

interface Props {
  personId: string;
  onMessageAdded?: () => void;
}

export function ChatThread({ personId, onMessageAdded }: Props) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const [body, setBody] = useState("");
  const [direction, setDirection] = useState<"sent" | "received">("received");
  const [saving, setSaving] = useState(false);

  const reload = useCallback(async () => {
    setLoading(true);
    const msgs = await getMessages(personId);
    setMessages(msgs);
    setLoading(false);
  }, [personId]);

  useEffect(() => { reload(); }, [reload]);

  async function handleSend() {
    if (!body.trim()) return;
    setSaving(true);
    try {
      await addMessage(personId, direction, body.trim(), "general");
      setBody("");
      await reload();
      onMessageAdded?.();
    } finally {
      setSaving(false);
    }
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      handleSend();
    }
  }

  function fmtTime(iso: string) {
    const d = new Date(iso);
    return d.toLocaleDateString("en-US", { month: "short", day: "numeric" }) +
      " " + d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  }

  return (
    <div className="flex flex-col h-full">
      {/* Messages */}
      <div className="flex-1 overflow-y-auto space-y-3 p-4 min-h-[200px] max-h-[500px]">
        {loading && <div className="text-sm text-slate-400">Loading messages...</div>}
        {!loading && messages.length === 0 && (
          <div className="text-sm text-slate-400 text-center py-8">
            No messages yet. Paste your first message below.
          </div>
        )}
        {messages.map((m) => (
          <div
            key={m.id}
            className={`flex ${m.direction === "sent" ? "justify-end" : "justify-start"}`}
          >
            <div
              className={`max-w-[80%] rounded-xl px-4 py-2.5 text-sm ${
                m.direction === "sent"
                  ? "bg-brand-600 text-white rounded-br-sm"
                  : "bg-slate-100 text-slate-800 rounded-bl-sm"
              }`}
            >
              <div className="whitespace-pre-wrap break-words">{m.body}</div>
              <div className={`text-[10px] mt-1 flex items-center gap-1 ${
                m.direction === "sent" ? "text-brand-200" : "text-slate-400"
              }`}>
                {m.direction === "sent" ? (
                  <ArrowUpRight className="h-3 w-3" />
                ) : (
                  <ArrowDownLeft className="h-3 w-3" />
                )}
                {fmtTime(m.created_at)}
                {m.message_type && m.message_type !== "general" && (
                  <span className={`ml-1 px-1.5 py-0.5 rounded text-[9px] font-medium ${
                    m.direction === "sent" ? "bg-brand-500" : "bg-slate-200 text-slate-600"
                  }`}>
                    {m.message_type === "intro_dm" ? "intro" :
                     m.message_type === "followup" ? `FU#${m.followup_num ?? ""}` :
                     m.message_type}
                  </span>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Input area */}
      <div className="border-t border-slate-200 p-3 space-y-2">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setDirection(direction === "sent" ? "received" : "sent")}
            className={`text-xs font-medium px-3 py-1.5 rounded-md border transition-colors ${
              direction === "sent"
                ? "bg-brand-50 text-brand-700 border-brand-200"
                : "bg-emerald-50 text-emerald-700 border-emerald-200"
            }`}
          >
            {direction === "sent" ? "You sent" : "They replied"}
          </button>
          <span className="text-[10px] text-slate-400">
            Click to toggle direction · Cmd+Enter to save
          </span>
        </div>
        <div className="flex gap-2">
          <textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Paste or type the message..."
            rows={2}
            className="flex-1 text-sm border border-slate-200 rounded-lg px-3 py-2 resize-none focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent"
          />
          <Button onClick={handleSend} disabled={saving || !body.trim()} className="self-end">
            <Send className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
