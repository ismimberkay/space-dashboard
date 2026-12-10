import type { ThemePreference } from "@/types";
import { glossary } from "@/content/glossary";
import { GlassButton } from "@/components/liquid-glass/glass-button";
import { InstrumentPanel } from "./InstrumentPanel";
import { InfoTooltip } from "./InfoTooltip";
import { LiteSwitch } from "./LiteSwitch";

interface Props {
  simpleMode: boolean;
  setSimpleMode: (value: boolean) => void;
  themePreference: ThemePreference;
  setThemePreference: (value: ThemePreference) => void;
  nightVision: boolean;
  setNightVision: (value: boolean) => void;
  deepSeekApiKey: string;
  setDeepSeekApiKey: (value: string) => void;
  chatReady: boolean;
}

export function SettingsPanel({
  simpleMode,
  setSimpleMode,
  themePreference,
  setThemePreference,
  nightVision,
  setNightVision,
  deepSeekApiKey,
  setDeepSeekApiKey,
  chatReady
}: Props) {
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
            Anahtar yalnızca bu tarayıcıda localStorage içinde saklanır, koda gömülmez.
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
}
