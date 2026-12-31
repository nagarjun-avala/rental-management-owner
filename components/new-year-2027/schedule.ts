/**
 * New Year 2027 greeting: when it shows, and what this device remembers.
 * Delete the whole `new-year-2027` folder (and its one line on the dashboard) once the greeting is over.
 */

/** 1 to 3 January 2027 by the device's own clock and time zone. */
export function inGreetingWindow(now: Date): boolean {
  return now.getFullYear() === 2027 && now.getMonth() === 0 && now.getDate() >= 1 && now.getDate() <= 3;
}

/** Add `?ny2027=preview` to the URL to see the greeting outside the window (it replays on every load). */
export const PREVIEW_PARAM = "ny2027";
export const PREVIEW_VALUE = "preview";

export const STORAGE_KEYS = {
  introSeen: "homeledger:ny2027:intro-seen",
  dismissed: "homeledger:ny2027:dismissed",
} as const;

export type GreetingStage = "off" | "intro" | "card";

/** What to show now. The full-screen fireworks play once per device; the card stays until closed or the window ends. */
export function greetingStage(opts: { now: Date; preview: boolean; introSeen: boolean; dismissed: boolean; reducedMotion: boolean }): GreetingStage {
  if (!opts.preview && !inGreetingWindow(opts.now)) return "off";
  if (opts.dismissed) return "off";
  if (!opts.introSeen && !opts.reducedMotion) return "intro";
  return "card";
}
