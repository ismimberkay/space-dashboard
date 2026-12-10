import { useCallback, useState } from "react";

export type SessionStorageGuard<T> = (value: unknown) => value is T;

export function useSessionStorage<T>(key: string, initial: T, guard?: SessionStorageGuard<T>): [T, (value: T) => void] {
  const [state, setState] = useState<T>(() => readInitialValue(key, initial, guard));

  const setValue = useCallback((value: T) => {
    setState(value);
    try {
      sessionStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Storage may be disabled or full; React state remains the source of truth.
    }
  }, [key]);

  return [state, setValue];
}

function readInitialValue<T>(key: string, initial: T, guard?: SessionStorageGuard<T>): T {
  try {
    const raw = sessionStorage.getItem(key);
    if (!raw) return initial;
    const parsed: unknown = JSON.parse(raw);
    if (guard && !guard(parsed)) {
      sessionStorage.removeItem(key);
      return initial;
    }
    return parsed as T;
  } catch {
    return initial;
  }
}
