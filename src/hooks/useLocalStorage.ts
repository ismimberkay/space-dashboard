import { useCallback, useEffect, useState } from "react";

export type LocalStorageGuard<T> = (value: unknown) => value is T;

interface StoredState<T> {
  key: string;
  value: T;
}

export function useLocalStorage<T>(key: string, initial: T, guard?: LocalStorageGuard<T>): [T, (value: T) => void] {
  const [state, setState] = useState<StoredState<T>>(() => ({ key, value: readInitialValue(key, initial, guard) }));

  // Key render sırasında değişirse state'i aynı render içinde sıfırla. Effect ile
  // yapılsaydı yazma effect'i eski değeri yeni key'e bir kez yazardı.
  if (state.key !== key) {
    setState({ key, value: readInitialValue(key, initial, guard) });
  }

  const value = state.key === key ? state.value : readInitialValue(key, initial, guard);

  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Storage may be disabled or full; React state remains the source of truth.
    }
  }, [key, value]);

  useEffect(() => {
    const handleStorage = (event: StorageEvent) => {
      if (event.key !== key) {
        return;
      }
      if (event.newValue === null) {
        setState({ key, value: initial });
        return;
      }
      try {
        const parsed: unknown = JSON.parse(event.newValue);
        if (!guard || guard(parsed)) {
          setState({ key, value: parsed as T });
        }
      } catch {
        // Ignore malformed values written by other tabs.
      }
    };
    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, [key, initial, guard]);

  const setValue = useCallback((next: T) => {
    setState({ key, value: next });
  }, [key]);

  return [value, setValue];
}

export function readInitialValue<T>(key: string, initial: T, guard?: LocalStorageGuard<T>): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) {
      return initial;
    }
    const parsed: unknown = JSON.parse(raw);
    if (guard && !guard(parsed)) {
      safelyRemove(key);
      return initial;
    }
    return parsed as T;
  } catch {
    safelyRemove(key);
    return initial;
  }
}

function safelyRemove(key: string): void {
  try {
    localStorage.removeItem(key);
  } catch {
    // No action is needed when storage is unavailable.
  }
}
