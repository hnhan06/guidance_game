"use client";

import { useCallback, useEffect, useRef, useState } from "react";

function isPlainObject(val: unknown): val is Record<string, unknown> {
  return Boolean(val) && typeof val === "object" && !Array.isArray(val);
}

export function useLocalStorage<T>(
  key: string,
  initialValue: T
): [T, (value: T | ((prev: T) => T)) => void, () => void] {
  const [storedValue, setStoredValue] = useState<T>(initialValue);
  const [hydrated, setHydrated] = useState(false);
  const initialRef = useRef(initialValue);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(key);
      if (raw !== null) {
        const parsed: unknown = JSON.parse(raw);
        if (isPlainObject(initialRef.current)) {
          if (isPlainObject(parsed)) {
            // Shallow-merge defaults so schema evolution never leaves undefined fields
            setStoredValue({ ...initialRef.current, ...parsed } as T);
          } else {
            setStoredValue(initialRef.current);
          }
        } else if (Array.isArray(initialRef.current)) {
          setStoredValue(Array.isArray(parsed) ? (parsed as T) : initialRef.current);
        } else {
          setStoredValue(parsed as T);
        }
      }
    } catch {
      setStoredValue(initialRef.current);
    } finally {
      setHydrated(true);
    }
  }, [key]);

  // Persist outside state updater (pure React StrictMode-safe)
  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(key, JSON.stringify(storedValue));
    } catch {
      // Ignore quota or privacy mode errors
    }
  }, [key, storedValue, hydrated]);

  const setValue = useCallback((value: T | ((prev: T) => T)) => {
    setStoredValue((prev) =>
      typeof value === "function" ? (value as (p: T) => T)(prev) : value
    );
  }, []);

  const resetValue = useCallback(() => {
    setStoredValue(initialRef.current);
    try {
      window.localStorage.removeItem(key);
    } catch {
      // Ignore storage errors
    }
  }, [key]);

  return [storedValue, setValue, resetValue];
}
