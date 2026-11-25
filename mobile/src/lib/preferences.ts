import { useEffect, useState } from 'react';
import { readJson, storageKeys, writeJson } from './storage';

let cached = false;
let loaded = false;
let loading: Promise<void> | null = null;
const listeners = new Set<(value: boolean) => void>();

export async function hydrateDataSaver(): Promise<void> {
  if (loaded) return;
  if (!loading) {
    loading = readJson<boolean>(storageKeys.dataSaver, false).then((value) => {
      cached = value;
      loaded = true;
      listeners.forEach((listener) => listener(cached));
    });
  }
  await loading;
}

export function getDataSaver(): boolean {
  return cached;
}

export async function setDataSaver(value: boolean): Promise<void> {
  cached = value;
  loaded = true;
  await writeJson(storageKeys.dataSaver, value);
  listeners.forEach((listener) => listener(value));
}

export function useDataSaver(): boolean {
  const [value, setValue] = useState(cached);
  useEffect(() => {
    void hydrateDataSaver();
    setValue(cached);
    const listener = (next: boolean): void => setValue(next);
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  }, []);
  return value;
}

/** The map intro is shown once, with a skip action and a clear location rationale. */
export async function hasSeenMapIntro(): Promise<boolean> {
  return readJson<boolean>(storageKeys.mapIntroSeen, false);
}

export async function setMapIntroSeen(): Promise<void> {
  await writeJson(storageKeys.mapIntroSeen, true);
}
