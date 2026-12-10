interface Props {
  online: boolean;
  staleSources: string[];
}

export function StatusBanner({ online, staleSources }: Props) {
  if (online && staleSources.length === 0) {
    return null;
  }

  return (
    <div className="status-banner mx-auto mt-4 max-w-[1440px]" role="status" aria-live="polite">
      {!online && <strong>Çevrimdışı: Ağ bağlantısı yok. Aşağıdaki veriler önbellekten geliyor.</strong>}
      {staleSources.length > 0 && <span>Bayat veri uyarısı: {staleSources.join(", ")}</span>}
    </div>
  );
}
