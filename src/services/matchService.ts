// Single entry point for all backend access. UI code imports from here only.
// When NEXT_PUBLIC_FIREBASE_API_KEY is missing, the app runs in Local Demo Mode.
import type { MatchBackend } from "./types";

export * from "./types";

export const isFirebaseConfigured = (): boolean => Boolean(process.env.NEXT_PUBLIC_FIREBASE_API_KEY);

let instance: Promise<MatchBackend> | null = null;

/** Lazily creates the backend (client-side only). Firebase SDK is code-split out of demo builds. */
export function loadMatchService(): Promise<MatchBackend> {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("matchService is client-only"));
  }
  instance ??= isFirebaseConfigured()
    ? import("./firebaseBackend").then((m) => new m.FirebaseBackend())
    : import("./demoBackend").then((m) => new m.DemoBackend());
  return instance;
}
