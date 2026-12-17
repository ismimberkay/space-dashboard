interface Props {
  online: boolean;
  staleSources: string[];
}

export function StatusBanner({ online, staleSources }: Props) {
  if (online && staleSources.length === 0) {
    return null;
  }

  return (
    <div
      className={online ? "status-banner status-banner-stale mx-auto mt-4 max-w-[1440px]" : "status-banner mx-auto mt-4 max-w-[1440px]"}
      role="status"
      aria-live="polite"
    >
      {!online && (
        <>
          <span className="status-pill warn">Çevrimdışı</span>
          <strong>Ağ bağlantısı yok. Önbellekte kayıtlı veriler gösteriliyor.</strong>
        </>
      )}
      {staleSources.length > 0 && (
        <span className="text-sm">
          {!online ? "· " : ""}Bayat önbellek: <strong>{staleSources.join(", ")}</strong> — uygun olduğunda yenileyebilirsiniz.
        </span>
      )}
    </div>
  );
}
