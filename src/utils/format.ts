export function formatAngle(value: number): string {
  return `${Math.round(value)}°`;
}

export function formatCloud(value: number | null): string {
  return value === null ? "tahmin yok" : `${Math.round(value)}%`;
}

export function formatDuration(seconds: number): string {
  const whole = Math.max(0, Math.round(seconds));
  const minutes = Math.floor(whole / 60);
  const rest = whole % 60;
  return `${minutes} dk ${rest} sn`;
}

export function formatCountdown(target: number, now: number): string {
  const diff = Math.abs(target - now);
  const total = Math.floor(diff / 1000);
  const days = Math.floor(total / 86400);
  const hours = Math.floor((total % 86400) / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  const prefix = target >= now ? "T-" : "T+";
  return `${prefix}${days}g ${hours.toString().padStart(2, "0")}s ${minutes.toString().padStart(2, "0")}d ${seconds.toString().padStart(2, "0")}sn`;
}

export function ageLabel(fetchedAt: number | null): string {
  if (!fetchedAt) {
    return "yok";
  }
  const minutes = Math.max(0, Math.round((Date.now() - fetchedAt) / 60000));
  if (minutes < 60) {
    return `${minutes} dk`;
  }
  const hours = Math.round(minutes / 60);
  return `${hours} sa`;
}
