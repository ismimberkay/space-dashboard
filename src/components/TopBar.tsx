import { memo, useState } from "react";
import { glossary } from "@/content/glossary";
import { cycleThemePreference } from "@/context/preferences";
import { usePreferences } from "@/context/PreferencesContext";
import { useInterval } from "@/hooks/useInterval";
import type { LocationInfo } from "@/types";
import { formatTime } from "@/utils/time";
import { InfoTooltip } from "./InfoTooltip";
import { LiteSwitch } from "./LiteSwitch";
import { TutorialDialog } from "./TutorialDialog";

interface Props {
  location: LocationInfo;
  timezone: string;
}

// Saniyelik saat yalnızca bu küçük bileşeni yeniden render eder; başlık,
// anahtarlar ve eğitim diyaloğu artık her saniye yeniden çizilmez.
const Clock = memo(function Clock({ localTimezone, utcMode }: { localTimezone: string; utcMode: boolean }) {
  const [now, setNow] = useState(() => Date.now());
  useInterval(() => setNow(Date.now()), 1000);

  return (
    <>
      {!utcMode && <span className="mono text-sm">Yerel {formatTime(now, localTimezone)}</span>}
      <span className="mono text-sm">UTC {formatTime(now, "UTC")}</span>
    </>
  );
});

export const TopBar = memo(function TopBar({ location, timezone }: Props) {
  const { utcMode, setUtcMode, simpleMode, setSimpleMode, themePreference, setThemePreference, resolvedTheme } = usePreferences();
  const cycleTheme = () => setThemePreference(cycleThemePreference(themePreference));
  const themeLabel = themePreference === "system" ? `Sistem (${resolvedTheme === "dark" ? "koyu" : "açık"})` : themePreference === "dark" ? "Koyu" : "Açık";

  return (
    <header className="topbar sticky top-0 z-20 flex flex-col gap-3 px-4 py-3 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
      <div className="min-w-0">
        <p className="eyebrow">Space Dashboard</p>
        <h1 className="m-0 truncate text-xl font-semibold tracking-tight sm:text-2xl">{location.name}</h1>
      </div>
      <div className="topbar-meta flex flex-wrap items-center gap-3">
        <Clock localTimezone={location.timezone} utcMode={utcMode} />
        <span className="inline-flex items-center gap-1">
          <LiteSwitch label="UTC göster" checked={utcMode} onChange={setUtcMode} />
          <InfoTooltip content={glossary.utcMode} />
        </span>
        <LiteSwitch label="Basit mod" checked={simpleMode} onChange={setSimpleMode} />
        <button type="button" className="glass-lite-button theme-cycle-button" onClick={cycleTheme} aria-label={`Tema: ${themeLabel}. Değiştirmek için tıklayın.`}>
          Tema: {themeLabel}
        </button>
        <TutorialDialog />
      </div>
    </header>
  );
});
