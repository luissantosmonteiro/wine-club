import { en, type Messages } from "./en.ts";
import { pt } from "./pt.ts";

export type { Messages };

/** To add a language: write its file, add it here, and translate src/content. */
export const LOCALES = { en, pt } satisfies Record<string, Messages>;
export type Locale = keyof typeof LOCALES;

export const isLocale = (x: unknown): x is Locale => typeof x === "string" && Object.hasOwn(LOCALES, x);

/** A saved choice wins, then the first browser language we speak, then English. */
export function pickLocale(saved: string | null, browser: readonly string[]): Locale {
  if (isLocale(saved)) return saved;
  return browser.map((l) => l.toLowerCase().split("-")[0]).find(isLocale) ?? "en";
}

/** Club dates are plain days, so format them in UTC. */
export const formatDate = (day: string, m: Messages, options: Intl.DateTimeFormatOptions): string =>
  new Intl.DateTimeFormat(m.dateLocale, { ...options, timeZone: "UTC" }).format(new Date(`${day}T00:00:00Z`));

export const fullDate = (day: string, m: Messages): string =>
  formatDate(day, m, { day: "numeric", month: "short", year: "numeric" });
