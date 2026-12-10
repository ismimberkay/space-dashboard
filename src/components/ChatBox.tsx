import { FormEvent, memo, useEffect, useRef, useState } from "react";
import { askDeepSeek, chatModeLabel, currentChatMode } from "@/api/deepseekChat";
import { GlassButton } from "@/components/liquid-glass/glass-button";
import type { ChatMessage, DashboardContextData } from "@/types";
import { chatHistoryKey, parseChatHistory, trimHistory } from "@/utils/chatHistory";
import { InstrumentPanel } from "./InstrumentPanel";

interface Props {
  apiKey: string;
  context: DashboardContextData;
}

export const ChatBox = memo(function ChatBox({ apiKey, context }: Props) {
  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    try {
      return parseChatHistory(sessionStorage.getItem(chatHistoryKey));
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      sessionStorage.setItem(chatHistoryKey, JSON.stringify(trimHistory(messages)));
    } catch {
      // Storage may be disabled; in-memory history is still shown.
    }
  }, [messages]);
  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState(() => currentChatMode(Date.now()));
  // Son yanıtın doğrulama notu: web araması gerçekten sonuç verdi mi, vermedi mi.
  const [verificationNote, setVerificationNote] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const interval = window.setInterval(() => setMode(currentChatMode(Date.now())), 60_000);
    return () => {
      window.clearInterval(interval);
      abortRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [messages, loading]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const text = question.trim();
    if (!text || loading) return;

    const userMessage: ChatMessage = {
      id: `user-${Date.now()}`,
      role: "user",
      content: text,
      createdAt: Date.now()
    };
    const history = [...messages, userMessage];
    setMessages(history);
    setQuestion("");
    setLoading(true);
    setError(null);
    const controller = new AbortController();
    abortRef.current?.abort();
    abortRef.current = controller;

    void askDeepSeek({ apiKey, question: text, history: messages, context, signal: controller.signal })
      .then(result => {
        if (controller.signal.aborted) return;
        setMode(result.mode);
        setVerificationNote(result.verificationNote);
        setMessages(current => [...current, {
          id: `assistant-${Date.now()}`,
          role: "assistant",
          content: result.answer,
          createdAt: Date.now()
        }]);
      })
      .catch(caught => {
        if (!controller.signal.aborted) {
          setError(caught instanceof Error ? caught.message : "Asistan yanıt veremedi.");
        }
      })
      .finally(() => {
        if (abortRef.current === controller) {
          abortRef.current = null;
          setLoading(false);
        }
      });
  };

  return (
    <InstrumentPanel className="chat-panel" aria-labelledby="chat-title">
      <div className="panel-title">
        <div>
          <p className="eyebrow">Uzay asistanı</p>
          <h2 id="chat-title">Dashboard verisine soru sor</h2>
        </div>
        {messages.length > 0 && (
          <GlassButton size="sm" onClick={() => {
            setMessages([]);
            setVerificationNote(null);
            try { sessionStorage.removeItem(chatHistoryKey); } catch { /* ignored */ }
          }} disabled={loading}>Sohbeti temizle</GlassButton>
        )}
      </div>

      <div className="chat-messages" aria-live="polite" aria-label="Sohbet mesajları">
        {messages.length === 0 && (
          <p className="notice">Örnek: “Bu gece ISS'i görebilir miyim?” veya “Sıradaki kesin saatli fırlatma hangisi?”</p>
        )}
        {messages.map(message => (
          <div key={message.id} className={`chat-message ${message.role}`}>
            <strong>{message.role === "user" ? "Sen" : "Asistan"}</strong>
            <p>{message.content}</p>
          </div>
        ))}
        {loading && <p className="chat-thinking">Yanıt hazırlanıyor…</p>}
        <div ref={endRef} />
      </div>

      {error && <p className="state mt-3" role="alert">{error}</p>}

      <form className="chat-form" onSubmit={submit}>
        <label className="sr-only" htmlFor="dashboard-chat-question">Sorunuz</label>
        <textarea
          id="dashboard-chat-question"
          className="glass-field chat-input"
          value={question}
          onChange={event => setQuestion(event.target.value)}
          onKeyDown={event => {
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              event.currentTarget.form?.requestSubmit();
            }
          }}
          placeholder="Bu gece ne gözlemleyebilirim?"
          rows={2}
          maxLength={800}
          disabled={loading}
        />
        <GlassButton type="submit" material="tinted" disabled={loading || question.trim().length === 0}>
          Gönder
        </GlassButton>
      </form>

      <p className="chat-mode-indicator">
        <span className={mode === "fast" ? "mode-dot fast" : "mode-dot verified"} aria-hidden="true" />
        {chatModeLabel(mode)}
      </p>
      {verificationNote && <p className="muted text-sm" role="status">Son yanıt: {verificationNote}</p>}
    </InstrumentPanel>
  );
});
