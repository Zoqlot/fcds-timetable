import type { FinalPreferences } from "./types";

export function preferencesKey(sessionId: string) {
  return "fcds-final:" + sessionId + ":v1";
}

export function loadPreferences(sessionId: string): Partial<FinalPreferences> | null {
  try {
    const raw = window.localStorage.getItem(preferencesKey(sessionId));
    return raw ? JSON.parse(raw) as Partial<FinalPreferences> : null;
  } catch {
    return null;
  }
}

export function savePreferences(sessionId: string, preferences: FinalPreferences) {
  try {
    window.localStorage.setItem(preferencesKey(sessionId), JSON.stringify(preferences));
  } catch {
    // Private browsing or full storage should never break timetable editing.
  }
}