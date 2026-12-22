import { fold } from "./text.ts";
import type { Club, ClubEvent, Wine } from "./types.ts";

export type Count = [key: string, n: number];

/** Count values, biggest first, ties in alphabetical order. */
export function countBy(values: Iterable<string>): Count[] {
  const m = new Map<string, number>();
  for (const v of values) m.set(v, (m.get(v) ?? 0) + 1);
  return [...m].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "pt"));
}

export const yearOf = (e: ClubEvent): string => e.date.slice(0, 4);

export const yearsOf = (club: Club): string[] =>
  [...new Set(club.events.map(yearOf))].sort().reverse();

export interface Season {
  events: ClubEvent[]; // newest first
  wines: Wine[]; // distinct, in tasting order
  bottles: number;
}

/** Everything that happened in one year, or in all of them. */
export function season(club: Club, year: string): Season {
  const byId = new Map(club.wines.map((w) => [w.id, w]));
  const events = club.events
    .filter((e) => year === "all" || yearOf(e) === year)
    .sort((a, b) => b.date.localeCompare(a.date));
  const ids = events.flatMap((e) => e.wines);
  const wines = [...new Set(ids)].flatMap((id) => byId.get(id) ?? []);
  return { events, wines, bottles: ids.length };
}

export interface WineFilter {
  text: string;
  type: string;
  country: string;
}

export function searchWines(wines: Wine[], f: WineFilter): Wine[] {
  const words = fold(f.text).split(/\s+/).filter(Boolean);
  return wines.filter((w) => {
    if (f.type && w.type !== f.type) return false;
    if (f.country && w.country !== f.country) return false;
    const hay = fold([w.name, w.producer, w.region, w.country, w.style ?? "", ...w.varieties].join(" "));
    return words.every((x) => hay.includes(x));
  });
}

/** Best Vivino rating. Few votes make a noisy average, so ask for a minimum. */
export const topRated = (wines: Wine[], minVotes = 25, n = 5): Wine[] =>
  wines
    .filter((w) => w.vivino.rating !== null && (w.vivino.count ?? 0) >= minVotes)
    .sort((a, b) => b.vivino.rating! - a.vivino.rating! || b.vivino.count! - a.vivino.count!)
    .slice(0, n);

export const mostRated = (wines: Wine[], n = 5): Wine[] =>
  wines
    .filter((w) => w.vivino.count !== null)
    .sort((a, b) => b.vivino.count! - a.vivino.count!)
    .slice(0, n);
