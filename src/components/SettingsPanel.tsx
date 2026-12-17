import { memo } from "react";
import type { IssPass, ThemePreference } from "@/types";
import { glossary } from "@/content/glossary";
import { GlassButton } from "@/components/liquid-glass/glass-button";
import { usePreferences } from "@/context/PreferencesContext";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import { useIssNotifications, type NotificationPermissionState } from "@/hooks/useIssNotifications";
import { isBooleanPreference } from "@/context/preferences";
import { isIssNotificationLeadMinutes, issNotificationLeadMinutes } from "@/utils/notificationPreferences";
import { InstrumentPanel } from "./InstrumentPanel";
import { InfoTooltip } from "./InfoTooltip";
import { LiteSwitch } from "./LiteSwitch";

interface Props {
  visibleIssPasses: IssPass[];
  timezone: string;
}

export function notificationStatusText(
  permission: NotificationPermissionState,
  enabled: boolean,
  leadMinutes: number
): string {
  if (permission === "unsupported") {
    return "Bu tarayıcı bildirim desteklemiyor.";
  }
  if (permission === "denied") {
    return "Bildirim izni tarayıcı ayarlarında engelli. İzni tarayıcı site ayarlarından açabilirsiniz.";
  }
  if (!enabled) {
    return "Uygulama içi ISS bildirimleri kapalı.";
  }
  if (permission !== "granted") {
    return "Bildirim izni verilmedi; uygulama içi ISS bildirimleri kapalı kaldı.";
  }
  return `Etkin. Görünür ISS geçişinden ${leadMinutes} dakika önce bildirim gönderilir.`;
}

export function isNotificationPermissionGranted(permission: NotificationPermissionState): boolean {
  return permission === "granted";
}

export function notificationLeadValue(value: string): number | null {
  const parsed = Number(value);
  return isIssNotificationLeadMinutes(parsed) ? parsed : null;
}

export const SettingsPanel = memo(function SettingsPanel({ visibleIssPasses, timezone }: Props) {
  const {
    themePreference,
    setThemePreference,
    nightVision,
    setNightVision,
    deepSeekApiKey,
    setDeepSeekApiKey
  } = usePreferences();
  const [notificationsEnabled, setNotificationsEnabled] = useLocalStorage<boolean>(
    "space-dashboard.issNotificationsEnabled",
    false,
    isBooleanPreference
  );
  const [notificationLeadMinutes, setNotificationLeadMinutes] = useLocalStorage<number>(
    "space-dashboard.issNotificationLeadMinutes",
    10,
    isIssNotificationLeadMinutes
  );
  const chatReady = deepSeekApiKey.trim().length > 0;
  const { permission, requestPermission } = useIssNotifications(
    visibleIssPasses,
    timezone,
    notificationsEnabled,
    notificationLeadMinutes
  );

  const toggleNotifications = async (enabled: boolean) => {
    if (!enabled) {
      setNotificationsEnabled(false);
      return;
    }
    if (permission === "granted") {
      setNotificationsEnabled(true);
      return;
    }
    const nextPermission = await requestPermission();
    setNotificationsEnabled(isNotificationPermissionGranted(nextPermission));
  };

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
          <LiteSwitch
            label="ISS bildirimlerini etkinleştir"
            checked={notificationsEnabled}
            disabled={permission === "unsupported"}
            onChange={enabled => { void toggleNotifications(enabled); }}
          />
          <label className="field-label mt-2">
            <span>Geçişten ne kadar önce?</span>
            <select
              className="glass-select-native"
              value={notificationLeadMinutes}
              onChange={event => {
                const lead = notificationLeadValue(event.target.value);
                if (lead !== null) setNotificationLeadMinutes(lead);
              }}
            >
              {issNotificationLeadMinutes.map(minutes => (
                <option key={minutes} value={minutes}>{minutes} dakika</option>
              ))}
            </select>
          </label>
          <p className="muted mb-0 mt-2 text-sm">
            {notificationStatusText(permission, notificationsEnabled, notificationLeadMinutes)}
          </p>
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
            Anahtar yalnızca bu sayfa açıkken bellekte tutulur; sayfa yenilenince veya sekme kapanınca silinir. Bu cihaz ortak kullanılıyorsa anahtarı girmeyin.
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
