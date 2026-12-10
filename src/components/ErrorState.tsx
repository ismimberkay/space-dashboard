interface Props {
  title: string;
  message: string | null;
}

export function ErrorState({ title, message }: Props) {
  return (
    <div className="state mt-3" role="status" aria-live="polite">
      <strong>Uyarı — {title}</strong>
      <p className="mb-0 mt-1">{message ?? "Veri alınamadı."}</p>
    </div>
  );
}
