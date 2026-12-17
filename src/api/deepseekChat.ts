import type { ChatMessage, DashboardContextData } from "../types";
import { formatDateTime, formatTime } from "../utils/time";

const deepSeekEndpoint = "https://api.deepseek.com/chat/completions";
// DeepSeek API belgelerine göre API'de kullanılan model kimliği "deepseek-flash"tır;
// bu kimlik şu anda DeepSeek-V4.1-Flash-1017 modeli tarafından sunulur.
// "DeepSeek-V4.1-Flash-1017" görünen addır, istek gövdesinde model kimliği olarak geçmez.
const deepSeekModel = "deepseek-flash";

export type ChatAnswerMode = "fast" | "verified";

export interface DeepSeekChatRequest {
  apiKey: string;
  question: string;
  history: ChatMessage[];
  context: DashboardContextData;
  signal?: AbortSignal | undefined;
}

interface DeepSeekChatResponse {
  answer: string;
  mode: ChatAnswerMode;
  /** Kaynak karşılaştırmalı modda web özeti sonuçları alınabildi mi? Hızlı modda her zaman false. */
  webChecked: boolean;
  verificationNote: string | null;
  truncated: boolean;
}

interface SearchResult {
  title: string;
  url: string;
  snippet: string;
}

export function currentChatMode(now = Date.now()): ChatAnswerMode {
  const date = new Date(now);
  const day = date.getUTCDay();
  const hour = date.getUTCHours();
  const weekday = day >= 1 && day <= 5;
  const peak = weekday && ((hour >= 1 && hour < 4) || (hour >= 6 && hour < 10));
  return peak ? "fast" : "verified";
}

export async function askDeepSeek({ apiKey, question, history, context, signal }: DeepSeekChatRequest): Promise<DeepSeekChatResponse> {
  const mode = currentChatMode(Date.now());
  const verificationResults = mode === "verified" ? await fetchWebSummaries(question, signal) : [];
  const messages = buildMessages(question, history, context, mode, verificationResults);
  const raw = await fetch(deepSeekEndpoint, {
    method: "POST",
    signal,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model: deepSeekModel,
      messages,
      temperature: 0.2,
      max_tokens: 800
    })
  });

  if (!raw.ok) {
    const text = await raw.text().catch(() => "");
    throw new Error(`DeepSeek isteği başarısız (${raw.status}). ${text.slice(0, 180)}`.trim());
  }

  const parsed: unknown = await raw.json();
  const { answer, truncated } = extractAssistantMessage(parsed);
  const webChecked = mode === "verified" && verificationResults.length > 0;
  return {
    answer,
    truncated,
    mode,
    webChecked,
    verificationNote: mode !== "verified"
      ? null
      : webChecked
        ? "Web özeti bulundu (DuckDuckGo Instant Answer / Wikipedia). Bu bağımsız bir doğrulama değildir; yalnızca ek bağlamdır."
        : "Web özeti bulunamadı; bu yanıt yalnızca site verisine dayanıyor."
  };
}

function buildMessages(
  question: string,
  history: ChatMessage[],
  context: DashboardContextData,
  mode: ChatAnswerMode,
  verificationResults: SearchResult[]
): Array<{ role: "system" | "user" | "assistant"; content: string }> {
  const recentHistory = history.slice(-6).map(message => ({ role: message.role, content: limitText(message.content, 2400) }));
  const contextText = serializeContext(context);
  const verificationText = verificationResults.length === 0
    ? "Web özeti sonucu yok veya alınamadı. Site verisini ana kaynak kabul et; web ile doğrulama yapıldığını iddia etme."
    : verificationResults.map((item, index) => `${index + 1}. ${limitText(item.title, 200)}\n${limitText(item.url, 500)}\n${limitText(item.snippet, 1200)}`).join("\n\n");

  return [
    {
      role: "system",
      content: [
        "Sen Space Dashboard içindeki yardımcı chatbox'sın.",
        "Önce verilen site bağlamını kullan. Bilmediğin şeyi uydurma.",
        "Yanıtları Türkçe, kısa ve doğrudan ver.",
        mode === "fast"
          ? "Çalışma modu: Hızlı mod. Yalnızca site verisini kullan; dış kaynak kontrolü yapıldığını iddia etme."
          : "Çalışma modu: Kaynak karşılaştırmalı mod. Web özeti sonuçları varsa site verisiyle karşılaştır. Bu sonuçlar DuckDuckGo Instant Answer veya Wikipedia özetidir; bağımsız doğrulama değildir, bunu iddia etme. Fark varsa 'site verisiyle web özeti arasında fark var' diye belirt."
      ].join("\n")
    },
    {
      role: "user",
      content: `SITE BAĞLAMI\n${contextText}\n\nWEB ÖZETİ (bağımsız doğrulama değil)\n${verificationText}`
    },
    ...recentHistory,
    { role: "user", content: question }
  ];
}

export function serializeContext(context: DashboardContextData): string {
  const launches = context.upcomingLaunches.slice(0, 8).map(item => ({
    name: item.name,
    provider: item.provider,
    rocket: item.rocket,
    time: item.net,
    precision: item.netPrecision,
    status: item.status.name,
    pad: item.pad,
    country: item.country
  }));
  const visibleIss = context.visibleIssPasses.slice(0, 5).map(pass => ({
    start: formatDateTime(pass.start, context.timezone),
    peak: formatTime(pass.peak, context.timezone),
    end: formatTime(pass.end, context.timezone),
    maxElevation: Math.round(pass.maxElevation),
    visibleDurationSeconds: Math.round(pass.visibleDurationSeconds),
    visibleWindow: pass.visibleStart !== null && pass.visibleEnd !== null
      ? `${formatTime(pass.visibleStart, context.timezone)}-${formatTime(pass.visibleEnd, context.timezone)}`
      : null,
    cloudCover: pass.cloudCover
  }));
  const planets = context.planetReport.bodies.map(body => ({
    body: body.body,
    observable: body.observable,
    reason: body.observable ? "Gözlemlenebilir" : body.reason,
    bestTime: body.bestTime ? formatTime(body.bestTime, context.timezone) : null,
    bestAltitude: body.bestAltitude === null ? null : Math.round(body.bestAltitude),
    equipment: body.equipment
  }));
  const weatherHours = context.weather?.hours.slice(0, 12).map(hour => ({
    time: formatTime(hour.time, context.timezone),
    cloudCover: hour.cloudCover
  })) ?? [];

  return JSON.stringify({
    generatedAt: new Date(context.generatedAt).toISOString(),
    location: {
      name: limitText(context.location.name, 160),
      latitude: context.location.latitude,
      longitude: context.location.longitude,
      elevationMeters: context.location.elevationMeters,
      source: context.location.source
    },
    timezone: context.timezone,
    upcomingLaunches: launches,
    visibleIssPasses: visibleIss,
    planets,
    tonight: {
      start: formatDateTime(context.planetReport.tonight.start, context.timezone),
      end: formatDateTime(context.planetReport.tonight.end, context.timezone),
      message: context.planetReport.tonight.message
    },
    weatherHours
  }, null, 2);
}

async function fetchWebSummaries(question: string, signal?: AbortSignal): Promise<SearchResult[]> {
  const query = question.slice(0, 240);
  const urls = [
    `https://api.duckduckgo.com/?q=${encodeURIComponent(query)}&format=json&no_redirect=1&no_html=1`,
    "https://en.wikipedia.org/api/rest_v1/page/summary/International_Space_Station"
  ];

  const results = await Promise.allSettled(urls.map(url => fetch(url, { signal }).then(response => response.ok ? response.json() as Promise<unknown> : null)));
  return results.flatMap(result => result.status === "fulfilled" ? parseSearchPayload(result.value) : []).slice(0, 5);
}

function parseSearchPayload(value: unknown): SearchResult[] {
  if (!value || typeof value !== "object") return [];
  const record = value as Record<string, unknown>;
  const directTitle = stringValue(record.Heading) ?? stringValue(record.title);
  const directSnippet = stringValue(record.AbstractText) ?? stringValue(record.extract);
  const directUrl = stringValue(record.AbstractURL) ?? stringValue(record.content_urls && typeof record.content_urls === "object" ? (record.content_urls as Record<string, unknown>).desktop : null);
  const direct: SearchResult[] = directTitle || directSnippet ? [{ title: directTitle ?? "Kaynak", url: directUrl ?? "", snippet: directSnippet ?? "" }] : [];

  const related = Array.isArray(record.RelatedTopics)
    ? record.RelatedTopics.flatMap(item => {
        if (!item || typeof item !== "object") return [];
        const topic = item as Record<string, unknown>;
        const text = stringValue(topic.Text);
        const firstUrl = stringValue(topic.FirstURL);
        return text ? [{ title: text.split(" - ")[0] ?? "Kaynak", url: firstUrl ?? "", snippet: text }] : [];
      })
    : [];
  return [...direct, ...related];
}

function extractAssistantMessage(value: unknown): { answer: string; truncated: boolean } {
  if (!value || typeof value !== "object") {
    throw new Error("DeepSeek yanıtı beklenen biçimde değil.");
  }
  const choices = (value as { choices?: unknown }).choices;
  if (!Array.isArray(choices)) {
    throw new Error("DeepSeek yanıtında choices alanı yok.");
  }
  const first = choices[0] as { finish_reason?: unknown; message?: { content?: unknown } } | undefined;
  const content = first?.message?.content;
  if (typeof content !== "string" || content.trim().length === 0) {
    throw new Error("DeepSeek boş yanıt döndürdü.");
  }
  return { answer: content.trim(), truncated: first?.finish_reason === "length" };
}

function limitText(value: string, maxLength: number): string {
  return value.length <= maxLength ? value : `${value.slice(0, maxLength - 1)}…`;
}

function stringValue(value: unknown): string | null {
  return typeof value === "string" && value.length > 0 ? value : null;
}

export function chatModeLabel(mode: ChatAnswerMode): string {
  return mode === "fast" ? "Hızlı mod (site verisi)" : "Kaynak karşılaştırmalı mod (site verisi + web özeti)";
}
