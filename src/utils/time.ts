const fallbackTimezone = "UTC";
const checkedTimezones = new Map<string, string>();

type FormatKind = "dateTime" | "time" | "dateOnly";
const formatterCache = new Map<string, Intl.DateTimeFormat>();

const formatOptions: Record<FormatKind, Intl.DateTimeFormatOptions> = {
  dateTime: { year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" },
  time: { hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" },
  dateOnly: { weekday: "short", month: "2-digit", day: "2-digit" }
};

export function safeTimezone(timezone: string): string {
  const cached = checkedTimezones.get(timezone);
  if (cached) {
    return cached;
  }
  try {
    new Intl.DateTimeFormat("tr-TR", { timeZone: timezone }).format(0);
    checkedTimezones.set(timezone, timezone);
    return timezone;
  } catch {
    checkedTimezones.set(timezone, fallbackTimezone);
    return fallbackTimezone;
  }
}

export function isValidTimezone(timezone: unknown): timezone is string {
  return typeof timezone === "string" && timezone.length > 0 && safeTimezone(timezone) === timezone;
}

function formatter(kind: FormatKind, timezone: string): Intl.DateTimeFormat {
  const zone = safeTimezone(timezone);
  const key = `${kind}|${zone}`;
  let cached = formatterCache.get(key);
  if (!cached) {
    cached = new Intl.DateTimeFormat("tr-TR", { ...formatOptions[kind], timeZone: zone });
    formatterCache.set(key, cached);
  }
  return cached;
}

export function formatDateTime(value: number, timezone: string): string {
  return formatter("dateTime", timezone).format(value);
}

export function formatTime(value: number, timezone: string): string {
  return formatter("time", timezone).format(value);
}

export function formatDateOnly(value: number, timezone: string): string {
  return formatter("dateOnly", timezone).format(value);
}

export function addDays(value: number, days: number): number {
  return value + days * 86400000;
}

export function startOfUtcDay(value: number): number {
  const date = new Date(value);
  return Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
}
