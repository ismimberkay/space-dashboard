import { useCallback, useEffect, useId, useRef, useState } from "react";
import { shouldOpenTooltipOnClick } from "@/utils/tooltipInteraction";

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
  const wrapperRef = useRef<HTMLSpanElement>(null);
  const tooltipId = useId();

  const close = useCallback(() => setOpen(false), []);

  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    const handlePointerDown = (event: PointerEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        close();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("pointerdown", handlePointerDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("pointerdown", handlePointerDown);
    };
  }, [open, close]);

  return (
    <span
      ref={wrapperRef}
      className="info-tooltip-wrap"
      onPointerEnter={event => {
        if (event.pointerType === "mouse") setOpen(true);
      }}
      onPointerLeave={event => {
        if (event.pointerType === "mouse" && !wrapperRef.current?.contains(document.activeElement)) setOpen(false);
      }}
      onBlur={event => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOpen(false);
      }}
    >
      <button
        ref={buttonRef}
        type="button"
        className="info-tooltip-btn"
        aria-label={label}
        aria-describedby={tooltipId}
        aria-expanded={open}
        onFocus={() => setOpen(true)}
        onClick={event => {
          if (shouldOpenTooltipOnClick(event.nativeEvent instanceof PointerEvent ? event.nativeEvent.pointerType : "", event.detail)) {
            setOpen(true);
          }
        }}
      >
        {/* Inline SVG — ℹ ikonu */}
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true" focusable="false">
          <circle cx="7" cy="7" r="6.5" stroke="currentColor" strokeWidth="1.2" />
          <rect x="6.3" y="6" width="1.4" height="4.5" rx="0.7" fill="currentColor" />
          <circle cx="7" cy="4" r="0.9" fill="currentColor" />
        </svg>
      </button>
      <span
        id={tooltipId}
        role="tooltip"
        className={open ? "info-tooltip-bubble" : "sr-only"}
      >
        {content}
      </span>
    </span>
  );
}
