interface Props {
  title: string;
  message: string | null;
  variant?: "error" | "warning";
}

export function ErrorState({ title, message, variant = "error" }: Props) {
  return (
    <div className={variant === "warning" ? "state state-warning mt-3" : "state mt-3"} role="status" aria-live="polite">
      <strong>{variant === "warning" ? `Uyarı — ${title}` : `Hata — ${title}`}</strong>
      <p className="mb-0 mt-1 text-sm">{message ?? "Veri alınamadı."}</p>
    </div>
  );
}
