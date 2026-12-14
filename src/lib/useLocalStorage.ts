"use client";

import { useCallback, useSyncExternalStore } from "react";

// Enkel localStorage-backed store for useSyncExternalStore.
// getServerSnapshot gjør at SSR og første klient-render er like (ingen hydration
// mismatch); etter mount leses localStorage og ved endring lagres verdien tilbake.
const snapshots = new Map<string, string>();
const listeners = new Set<() => void>();

function readSnapshot(key: string, initialValue: unknown): string {
  const cached = snapshots.get(key);
  if (cached !== undefined) return cached;
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(key);
  } catch {
    raw = null; // localStorage utilgjengelig (f.eks. privat modus)
  }
  const snap = raw ?? JSON.stringify(initialValue);
  snapshots.set(key, snap);
  return snap;
}

function subscribe(onStoreChange: () => void): () => void {
  listeners.add(onStoreChange);
  // "storage" fyrer i andre faner — synkroniser dem også
  const handler = (e: StorageEvent) => {
    if (e.key === null || snapshots.has(e.key)) onStoreChange();
  };
  window.addEventListener("storage", handler);
  return () => {
    listeners.delete(onStoreChange);
    window.removeEventListener("storage", handler);
  };
}

function emit() {
  listeners.forEach((l) => l());
}

// useState-lik hook som også lagres i localStorage, slik at verdien overlever refresh.
export function useLocalStorageState<T>(
  key: string,
  initialValue: T,
): [T, (value: T | ((prev: T) => T)) => void] {
  const snapshot = useSyncExternalStore(
    subscribe,
    () => readSnapshot(key, initialValue),
    () => JSON.stringify(initialValue), // server snapshot
  );
  const value = JSON.parse(snapshot) as T;

  const setValue = useCallback(
    (next: T | ((prev: T) => T)) => {
      const current = JSON.parse(readSnapshot(key, initialValue)) as T;
      const resolved =
        typeof next === "function" ? (next as (prev: T) => T)(current) : next;
      const snap = JSON.stringify(resolved);
      snapshots.set(key, snap);
      try {
        window.localStorage.setItem(key, snap);
      } catch {
        // localStorage full eller utilgjengelig — ikke kritisk
      }
      emit();
    },
    [key, initialValue],
  );

  return [value, setValue];
}
