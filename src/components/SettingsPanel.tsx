import { memo } from "react";
import type { IssPass, ThemePreference } from "@/types";
import { glossary } from "@/content/glossary";
import { GlassButton } from "@/components/liquid-glass/glass-button";
import { usePreferences } from "@/context/PreferencesContext";
import { useIssNotifications, type NotificationPermissionState } from "@/hooks/useIssNotifications";
import { InstrumentPanel } from "./InstrumentPanel";
import { InfoTooltip } from "./InfoTooltip";
import { LiteSwitch } from "./LiteSwitch";

interface Props {
  visibleIssPasses: IssPass[];
  timezone: string;
}

export function notificationStatusText(permission: NotificationPermissionState): string {
  switch (permission) {
    case "granted":
      return "Bildirim açık. Bir sonraki görünür geçişten 10 dakika önce haber verilir.";
    case "denied":
      return "Bildirim engellendi. Tarayıcı site ayarlarından izin verebilirsiniz.";
    case "unsupported":
      return "Bu tarayıcı bildirim desteklemiyor.";
    default:
      return "Bildirim kapalı. İzin verirseniz geçiş öncesi hatırlatılır.";
  }
}

export const SettingsPanel = memo(function SettingsPanel({ visibleIssPasses, timezone }: Props) {
  const {
    simpleMode,
    setSimpleMode,
    themePreference,
    setThemePreference,
    nightVision,
    setNightVision,
    deepSeekApiKey,
    setDeepSeekApiKey
  } = usePreferences();
  const chatReady = deepSeekApiKey.trim().length > 0;
  const { permission, requestPermission } = useIssNotifications(visibleIssPasses, timezone);

  return (
    <InstrumentPanel className="settings-panel" aria-labelledby="settings-title">
      <div className="panel-title">
        <div>
          <p className="eyebrow">Ayarlar</p>
          <h2 id="settings-title">Görünüm ve asistan</h2>
        </div>
      </div>

      <div className="settings-grid">
        <div className="settings-block">
          <div className="settings-row">
            <LiteSwitch label="Basit mod" checked={simpleMode} onChange={setSimpleMode} />
            <InfoTooltip content="Basit mod yalnızca en yakın fırlatma, ISS var/yok, bulut ve görülebilecek gezegen sayısını gösterir; teknik grafikler ve tablolar gizlenir." />
          </div>
          <p className="muted text-sm">Detaylı astronomi tablolarını gizleyip hızlı özet görünümüne geçer.</p>
        </div>

        <div className="settings-block">
          <label className="field-label">
            <span>Tema</span>
            <select
              className="glass-select-native"
              value={themePreference}
              onChange={event => setThemePreference(event.target.value as ThemePreference)}
            >
              <option value="system">Sistem temasını izle</option>
              <option value="dark">Koyu</option>
              <option value="light">Açık</option>
            </select>
          </label>
          <div className="mt-2 settings-row">
            <LiteSwitch label="Gece görüşü" checked={nightVision} onChange={setNightVision} />
            <InfoTooltip content={glossary.nightVision} />
          </div>
          <div className="mt-2 settings-row">
            <span className="muted text-sm">ISS geçiş bildirimi</span>
            <InfoTooltip content={glossary.issNotification} />
          </div>
          <p className="muted text-sm">{notificationStatusText(permission)}</p>
          {permission === "default" && (
            <GlassButton size="sm" onClick={() => { void requestPermission(); }}>Bildirime izin ver</GlassButton>
          )}
        </div>

        <div className="settings-block settings-api-block">
          <label className="field-label">
            <span>DeepSeek API anahtarı</span>
            <input
              className="glass-field"
              type="password"
              autoComplete="off"
              value={deepSeekApiKey}
              onChange={event => setDeepSeekApiKey(event.target.value.trim())}
              placeholder="sk-..."
            />
          </label>
          <p className="muted text-sm">
            Anahtar yalnızca bu sekmenin sessionStorage alanında şifresiz tutulur ve sekme kapanınca silinir. Bu cihaz ortak kullanılıyorsa anahtarı girmeyin.
          </p>
          <div className="settings-row mt-2">
            <span className={chatReady ? "status-pill good" : "status-pill low"}>
              {chatReady ? "Chatbox aktif" : "Anahtar girilince chatbox açılır"}
            </span>
            {deepSeekApiKey && (
              <GlassButton size="sm" onClick={() => setDeepSeekApiKey("")}>Anahtarı sil</GlassButton>
            )}
          </div>
        </div>
      </div>
    </InstrumentPanel>
  );
});
