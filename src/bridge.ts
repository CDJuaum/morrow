// Thin wrapper over Tauri commands. In a plain browser (npm run dev) there is no backend: callers get null.
import { invoke } from "@tauri-apps/api/core";

export const isTauri = () => "__TAURI_INTERNALS__" in window;

export async function call<T>(cmd: string, args?: Record<string, unknown>): Promise<T | null> {
  if (!isTauri()) return null;
  return invoke<T>(cmd, args);
}

export interface StorageInfo { dbPath: string; schemaVersion: number; encrypted: boolean; accounts: number; messages: number }
