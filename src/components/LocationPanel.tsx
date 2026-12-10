import { useEffect, useRef, useState } from "react";
import { resolveTimezone, searchCities } from "@/api/location";
import { GlassButton } from "@/components/liquid-glass/glass-button";
import type { LocationInfo } from "@/types";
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
  const [message, setMessage] = useState<string | null>(null);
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
    setMessage("Saat dilimi alınıyor.");

    void resolveTimezone(latitude, longitude, elevationMeters, name, source, { signal: controller.signal })
      .then(value => {
        if (!controller.signal.aborted) {
          setLocation(value);
          setMessage("Konum güncellendi.");
        }
      })
      .catch(error => {
        if (!controller.signal.aborted) {
          setMessage(error instanceof Error ? error.message : "Konum güncellenemedi.");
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
    const latitude = Number(lat);
    const longitude = Number(lon);
    if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90 || !Number.isFinite(longitude) || longitude < -180 || longitude > 180) {
      setMessage("Enlem -90 ile 90, boylam -180 ile 180 arasında olmalı.");
      return;
    }
    resolveAndApply(latitude, longitude, location.elevationMeters, `Manuel ${latitude.toFixed(2)}, ${longitude.toFixed(2)}`, "manual");
  };

  const useMyLocation = () => {
    if (!navigator.geolocation) {
      setMessage("Tarayıcı konum özelliğini desteklemiyor.");
      return;
    }
    setResolving(true);
    setMessage("Tarayıcı konumu alınıyor.");
    navigator.geolocation.getCurrentPosition(
      position => {
        const latitude = position.coords.latitude;
        const longitude = position.coords.longitude;
        const elevation = position.coords.altitude ?? 0;
        resolveAndApply(latitude, longitude, elevation, "Mevcut konum", "geolocation");
      },
      error => {
        setResolving(false);
        setMessage(error.message);
      },
      { enableHighAccuracy: false, timeout: 10000 }
    );
  };

  const runCitySearch = () => {
    const query = city.trim();
    if (query.length < 2) {
      setCityResults([]);
      setMessage("Aramak için en az 2 karakter yazın.");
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
          setMessage(results.length === 0 ? "Şehir bulunamadı." : null);
        }
      })
      .catch(error => {
        if (!controller.signal.aborted) {
          setMessage(error instanceof Error ? error.message : "Şehir araması başarısız.");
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
    setMessage("Konum güncellendi.");
  };

  return (
    <InstrumentPanel className="location-panel" aria-labelledby="location-title">
      <div className="panel-title">
        <div>
          <p className="eyebrow">Konum</p>
          <h2 id="location-title">Gözlem noktası</h2>
        </div>
        <GlassButton size="md" onClick={useMyLocation} disabled={resolving}>
          {resolving ? "Konum alınıyor" : "Konumumu kullan"}
        </GlassButton>
      </div>
      <div className="mb-3 grid grid-cols-1 items-end gap-2.5 md:grid-cols-[1fr_1fr_auto]">
        <label className="field-label">
          <span>Enlem</span>
          <input className="glass-field" value={lat} onChange={event => setLat(event.target.value)} inputMode="decimal" />
        </label>
        <label className="field-label">
          <span>Boylam</span>
          <input className="glass-field" value={lon} onChange={event => setLon(event.target.value)} inputMode="decimal" />
        </label>
        <GlassButton size="md" onClick={applyManual} disabled={resolving}>
          Manuel uygula
        </GlassButton>
      </div>
      <div className="mb-3 grid grid-cols-1 items-end gap-2.5 md:grid-cols-[1fr_auto]">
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
          {searching ? "Aranıyor" : "Ara"}
        </GlassButton>
      </div>
      {cityResults.length > 0 && (
        <div className="chips mb-3">
          {cityResults.map(item => (
            <button
              key={`${item.name}-${item.latitude}-${item.longitude}`}
              type="button"
              className="chip-btn"
              onClick={() => chooseCity(item)}
            >
              {item.name}
            </button>
          ))}
        </div>
      )}
      <p className="muted mono text-sm">
        {location.latitude.toFixed(3)}, {location.longitude.toFixed(3)} · {Math.round(location.elevationMeters)} m · {location.timezone}
      </p>
      {message && <p className="notice mt-3" role="status" aria-live="polite">{message}</p>}
    </InstrumentPanel>
  );
}
