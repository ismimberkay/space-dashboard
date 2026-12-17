import { FormEvent, memo, useEffect, useRef, useState } from "react";
import { askDeepSeek, chatModeLabel, currentChatMode } from "@/api/deepseekChat";
import { GlassButton } from "@/components/liquid-glass/glass-button";
import type { ChatMessage, DashboardContextData } from "@/types";
import { chatHistoryKey, latestUserMessage, parseChatHistory, trimHistory } from "@/utils/chatHistory";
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
  const [truncated, setTruncated] = useState(false);
  const [copiedMessageId, setCopiedMessageId] = useState<string | null>(null);
  const [copyError, setCopyError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const latestUser = latestUserMessage(messages);
  const latestUserIndex = latestUser ? messages.findIndex(message => message.id === latestUser.id) : -1;
  const lastRequestRef = useRef<{ question: string; history: ChatMessage[] } | null>(
    latestUser && latestUserIndex >= 0
      ? { question: latestUser.content, history: messages.slice(0, latestUserIndex) }
      : null
  );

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

  const sendQuestion = (text: string, history: ChatMessage[]) => {
    if (!text || loading) return;
    lastRequestRef.current = { question: text, history };
    const userMessage: ChatMessage = {
      id: `user-${Date.now()}`,
      role: "user",
      content: text,
      createdAt: Date.now()
    };
    setMessages([...history, userMessage]);
    setQuestion("");
    setLoading(true);
    setError(null);
    setTruncated(false);
    const controller = new AbortController();
    abortRef.current?.abort();
    abortRef.current = controller;

    void askDeepSeek({ apiKey, question: text, history, context, signal: controller.signal })
      .then(result => {
        if (controller.signal.aborted) return;
        setMode(result.mode);
        setVerificationNote(result.verificationNote);
        setTruncated(result.truncated);
        setMessages(current => [...current, {
          id: `assistant-${Date.now()}`,
          role: "assistant",
          content: result.answer,
          createdAt: Date.now()
        }]);
      })
      .catch(caught => {
        if (!controller.signal.aborted) {
          setMessages(current => current.filter(message => message.id !== userMessage.id));
          setQuestion(text);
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

  const submit = (event: FormEvent) => {
    event.preventDefault();
    sendQuestion(question.trim(), messages);
  };

  const retryLastQuestion = () => {
    const lastRequest = lastRequestRef.current;
    if (lastRequest) sendQuestion(lastRequest.question, lastRequest.history);
  };

  const cancelRequest = () => {
    const controller = abortRef.current;
    if (!controller) return;
    controller.abort();
    abortRef.current = null;
    setLoading(false);
    setError("İstek iptal edildi. Son soruyu yeniden gönderebilirsiniz.");
  };

  const copyResponse = async (message: ChatMessage) => {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopiedMessageId(message.id);
      setCopyError(null);
    } catch {
      setCopiedMessageId(null);
      setCopyError("Yanıt panoya kopyalanamadı.");
    }
  };

  return (
    <InstrumentPanel className="chat-panel" aria-labelledby="chat-title">
      <div className="panel-title">
        <div>
          <p className="eyebrow">Uzay asistanı</p>
          <h2 id="chat-title">Dashboard verisine soru sor</h2>
        </div>
        {messages.length > 0 && (
          <div className="chat-header-actions">
            {lastRequestRef.current && !loading && (
              <GlassButton size="sm" onClick={retryLastQuestion}>
                {error ? "Tekrar dene" : "Son soruyu yeniden sor"}
              </GlassButton>
            )}
            <GlassButton size="sm" onClick={() => {
              setMessages([]);
              setQuestion("");
              setError(null);
              setVerificationNote(null);
              setTruncated(false);
              setCopiedMessageId(null);
              lastRequestRef.current = null;
              try { sessionStorage.removeItem(chatHistoryKey); } catch { /* ignored */ }
            }} disabled={loading}>Sohbeti temizle</GlassButton>
          </div>
        )}
      </div>

      <div className="chat-messages" role="log" aria-label="Sohbet mesajları" aria-relevant="additions text" aria-live="polite">
        {messages.length === 0 && (
          <p className="notice">Örnek: “Bu gece ISS'i görebilir miyim?” veya “Sıradaki kesin saatli fırlatma hangisi?”</p>
        )}
        {messages.map(message => (
          <div key={message.id} className={`chat-message ${message.role}`}>
            <div className="chat-message-header">
              <strong>{message.role === "user" ? "Sen" : "Asistan"}</strong>
              {message.role === "assistant" && (
                <GlassButton size="sm" onClick={() => { void copyResponse(message); }}>
                  {copiedMessageId === message.id ? "Kopyalandı" : "Yanıtı kopyala"}
                </GlassButton>
              )}
            </div>
            <p>{message.content}</p>
          </div>
        ))}
        {loading && <p className="chat-thinking">Yanıt hazırlanıyor…</p>}
        <div ref={endRef} />
      </div>

      <p className="sr-only" role="status" aria-live="polite">
        {loading ? "Yanıt hazırlanıyor…" : ""}
      </p>

      {error && <p className="state mt-3" role="alert">{error}</p>}
      {copyError && <p className="state mt-3" role="alert">{copyError}</p>}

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
        <div className="chat-form-actions">
          {loading && <GlassButton type="button" onClick={cancelRequest}>İsteği iptal et</GlassButton>}
          <GlassButton type="submit" material="tinted" disabled={loading || question.trim().length === 0}>
            Gönder
          </GlassButton>
        </div>
      </form>
      <p className="sr-only" role="status" aria-live="polite">
        {copiedMessageId ? "Yanıt panoya kopyalandı." : copyError ?? ""}
      </p>

      <p className="chat-mode-indicator">
        <span className={mode === "fast" ? "mode-dot fast" : "mode-dot verified"} aria-hidden="true" />
        {chatModeLabel(mode)}
      </p>
      {truncated && <p className="notice mt-2" role="status">Yanıt token sınırına ulaştığı için kesilmiş olabilir.</p>}
      {verificationNote && <p className="muted text-sm" role="status">Son yanıt: {verificationNote}</p>}
      <p className="muted text-sm">
        Sorularınız DeepSeek'e; kaynak karşılaştırmalı modda ayrıca DuckDuckGo Instant Answer ve Wikipedia'ya gönderilir.
      </p>
    </InstrumentPanel>
  );
});
