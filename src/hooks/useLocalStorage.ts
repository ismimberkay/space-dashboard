import { useCallback, useEffect, useState } from "react";

export type LocalStorageGuard<T> = (value: unknown) => value is T;

export function useLocalStorage<T>(key: string, initial: T, guard?: LocalStorageGuard<T>): [T, (value: T) => void] {
  const [state, setState] = useState<T>(() => readInitialValue(key, initial, guard));

  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(state));
    } catch {
      // Storage may be disabled or full; React state remains the source of truth.
    }
  }, [key, state]);

  const setValue = useCallback((value: T) => {
    setState(value);
  }, []);

  return [state, setValue];
}

function readInitialValue<T>(key: string, initial: T, guard?: LocalStorageGuard<T>): T {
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
