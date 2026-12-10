import { useCallback, useEffect, useRef, useState } from "react";

interface Props {
  content: string;
  label?: string;
}

/**
 * Teknik terimlerin yanındaki küçük bilgi ikonu.
 * - Masaüstü: hover ve focus ile açılır.
 * - Mobil: tıklayınca açılır, dışarı tıklayınca kapanır.
 * - Erişilebilirlik: role="tooltip", aria-describedby bağlantısı.
 */
export function InfoTooltip({ content, label = "Bilgi" }: Props) {
  const [open, setOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const tooltipId = useRef(`tooltip-${Math.random().toString(36).slice(2)}`);

  const close = useCallback(() => setOpen(false), []);

  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    const handleClickOutside = (event: MouseEvent) => {
      if (buttonRef.current && !buttonRef.current.contains(event.target as Node)) {
        close();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [open, close]);

  return (
    <span className="info-tooltip-wrap" style={{ display: "inline-flex", alignItems: "center" }}>
      <button
        ref={buttonRef}
        type="button"
        className="info-tooltip-btn"
        aria-label={label}
        aria-describedby={open ? tooltipId.current : undefined}
        aria-expanded={open}
        onClick={() => setOpen(previous => !previous)}
        onMouseEnter={() => setOpen(true)}
        onMouseLeave={() => setOpen(false)}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
      >
        {/* Inline SVG — ℹ ikonu */}
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true" focusable="false">
          <circle cx="7" cy="7" r="6.5" stroke="currentColor" strokeWidth="1.2" />
          <rect x="6.3" y="6" width="1.4" height="4.5" rx="0.7" fill="currentColor" />
          <circle cx="7" cy="4" r="0.9" fill="currentColor" />
        </svg>
      </button>
      {open && (
        <span
          id={tooltipId.current}
          role="tooltip"
          className="info-tooltip-bubble"
        >
          {content}
        </span>
      )}
    </span>
  );
}
