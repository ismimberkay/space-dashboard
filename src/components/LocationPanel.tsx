import { useEffect, useRef, useState } from "react";
import { resolveTimezone, searchCities } from "@/api/location";
import { GlassButton } from "@/components/liquid-glass/glass-button";
import type { LocationInfo } from "@/types";
import { parseCoordinateInput } from "@/utils/coordinates";
import { locationAppliedMessage, translateGeolocationError } from "@/utils/locationMessages";
import { InstrumentPanel } from "./InstrumentPanel";

interface Props {
  location: LocationInfo;
  setLocation: (location: LocationInfo) => void;
}

export function LocationPanel({ location, setLocation }: Props) {
  const [lat, setLat] = useState(location.latitude.toString());
  const [lon, setLon] = useState(location.longitude.toString());
  const [city, setCity] = useState("");
  const [cityResults, setCityResults] = useState<LocationInfo[]>([]);
  const [message, setMessage] = useState<{ tone: "info" | "error"; text: string } | null>(null);
  const [resolving, setResolving] = useState(false);
  const [searching, setSearching] = useState(false);
  const resolveController = useRef<AbortController | null>(null);
  const searchController = useRef<AbortController | null>(null);

  useEffect(() => {
    setLat(location.latitude.toString());
    setLon(location.longitude.toString());
  }, [location.latitude, location.longitude]);

  useEffect(() => () => {
    resolveController.current?.abort();
    searchController.current?.abort();
  }, []);

  const resolveAndApply = (
    latitude: number,
    longitude: number,
    elevationMeters: number,
    name: string,
    source: "geolocation" | "manual"
  ) => {
    resolveController.current?.abort();
    const controller = new AbortController();
    resolveController.current = controller;
    setResolving(true);
    setMessage({ tone: "info", text: "Saat dilimi ve yükseklik bilgisi alınıyor…" });

    void resolveTimezone(latitude, longitude, elevationMeters, name, source, { signal: controller.signal })
      .then(value => {
        if (!controller.signal.aborted) {
          setLocation(value);
          setCityResults([]);
          setMessage({ tone: "info", text: locationAppliedMessage(value.name) });
        }
      })
      .catch(error => {
        if (!controller.signal.aborted) {
          setMessage({
            tone: "error",
            text: error instanceof Error ? error.message : "Saat dilimi alınamadığı için konum güncellenemedi."
          });
        }
      })
      .finally(() => {
        if (resolveController.current === controller) {
          resolveController.current = null;
          setResolving(false);
        }
      });
  };

  const applyManual = () => {
    const latitude = parseCoordinateInput(lat);
    const longitude = parseCoordinateInput(lon);
    if (
      latitude === null || longitude === null ||
      latitude < -90 || latitude > 90 ||
      longitude < -180 || longitude > 180
    ) {
      setMessage({ tone: "error", text: "Enlem -90 ile 90, boylam -180 ile 180 arasında olmalı." });
      return;
    }
    resolveAndApply(latitude, longitude, location.elevationMeters, `Manuel ${latitude.toFixed(2)}, ${longitude.toFixed(2)}`, "manual");
  };

  const useMyLocation = () => {
    if (!navigator.geolocation) {
      setMessage({ tone: "error", text: "Bu tarayıcı konum özelliğini desteklemiyor." });
      return;
    }
    setResolving(true);
    setMessage({ tone: "info", text: "Tarayıcıdan konum alınıyor…" });
    navigator.geolocation.getCurrentPosition(
      position => {
        const latitude = position.coords.latitude;
        const longitude = position.coords.longitude;
        const elevation = position.coords.altitude ?? 0;
        resolveAndApply(latitude, longitude, elevation, "Mevcut konum", "geolocation");
      },
      error => {
        setResolving(false);
        setMessage({ tone: "error", text: translateGeolocationError(error.code, error.message) });
      },
      { enableHighAccuracy: false, timeout: 10000 }
    );
  };

  const runCitySearch = () => {
    const query = city.trim();
    if (query.length < 2) {
      setCityResults([]);
      setMessage({ tone: "error", text: "Şehir aramak için en az 2 karakter yazın." });
      return;
    }

    searchController.current?.abort();
    const controller = new AbortController();
    searchController.current = controller;
    setSearching(true);
    setMessage(null);

    void searchCities(query, { signal: controller.signal })
      .then(results => {
        if (!controller.signal.aborted) {
          setCityResults(results);
          setMessage(
            results.length === 0
              ? { tone: "error", text: `“${query}” için eşleşen şehir bulunamadı.` }
              : { tone: "info", text: `${results.length} sonuç bulundu. Seçmek için bir şehre tıklayın.` }
          );
        }
      })
      .catch(error => {
        if (!controller.signal.aborted) {
          setMessage({ tone: "error", text: error instanceof Error ? error.message : "Şehir araması başarısız." });
        }
      })
      .finally(() => {
        if (searchController.current === controller) {
          searchController.current = null;
          setSearching(false);
        }
      });
  };

  const chooseCity = (item: LocationInfo) => {
    resolveController.current?.abort();
    searchController.current?.abort();
    setLocation(item);
    setCity(item.name);
    setCityResults([]);
    setMessage({ tone: "info", text: locationAppliedMessage(item.name) });
  };

  return (
    <InstrumentPanel className="location-panel" aria-labelledby="location-title">
      <div className="location-header">
        <div className="min-w-0">
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <p className="eyebrow m-0">Konum</p>
            <span className="muted mono text-xs sm:text-sm">
              {location.name} · {location.latitude.toFixed(3)}, {location.longitude.toFixed(3)} · {Math.round(location.elevationMeters)} m · {location.timezone}
            </span>
          </div>
          <h2 id="location-title" className="mt-1 mb-0">Gözlem noktası</h2>
        </div>
        <GlassButton size="sm" onClick={useMyLocation} disabled={resolving}>
          {resolving ? "Konum alınıyor…" : "Konumumu kullan"}
        </GlassButton>
      </div>

      <div className="location-controls mt-3">
        <div className="location-search-group">
          <label className="field-label">
            <span>Şehir ara</span>
            <input
              className="glass-field"
              value={city}
              onChange={event => setCity(event.target.value)}
              onKeyDown={event => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  runCitySearch();
                }
              }}
              placeholder="Örn. Adana, İstanbul, Ankara"
            />
          </label>
          <GlassButton size="md" onClick={runCitySearch} disabled={searching}>
            {searching ? "Aranıyor…" : "Şehir ara"}
          </GlassButton>
        </div>

        <div className="location-coords-group">
          <label className="field-label">
            <span>Enlem</span>
            <input className="glass-field" value={lat} onChange={event => setLat(event.target.value)} inputMode="decimal" />
          </label>
          <label className="field-label">
            <span>Boylam</span>
            <input className="glass-field" value={lon} onChange={event => setLon(event.target.value)} inputMode="decimal" />
          </label>
          <GlassButton size="md" onClick={applyManual} disabled={resolving}>
            Koordinatı uygula
          </GlassButton>
        </div>
      </div>

      {cityResults.length > 0 && (
        <div className="chips mt-3" role="listbox" aria-label="Şehir arama sonuçları">
          {cityResults.map(item => (
            <button
              key={`${item.name}-${item.latitude}-${item.longitude}`}
              type="button"
              className="chip-btn chip-btn-rich"
              onClick={() => chooseCity(item)}
            >
              <strong>{item.name}</strong>
              <span className="muted mono text-xs">
                {item.latitude.toFixed(2)}, {item.longitude.toFixed(2)} · {item.timezone}
              </span>
            </button>
          ))}
        </div>
      )}

      {message && (
        <p className={message.tone === "error" ? "state mt-3 mb-0 text-sm" : "notice mt-3 mb-0 text-sm"} role="status" aria-live="polite">
          {message.text}
        </p>
      )}
    </InstrumentPanel>
  );
}
