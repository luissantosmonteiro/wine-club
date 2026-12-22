import facts from "../content/cards.json" with { type: "json" };
import { LOCALES, type Locale } from "../i18n/index.ts";
import { fold } from "./text.ts";
import type { Club } from "./types.ts";

export interface Card {
  id: string; // stable in every language: it is the key of the learner's progress
  topic: string;
  q: string;
  a: string;
  source?: string;
}

/** Hand-written facts first, then cards made from the grape notes that are filled in. */
export function buildDeck(club: Club, locale: Locale): Card[] {
  const m = LOCALES[locale].cards;
  const written = facts.map((f): Card => ({
    id: f.id, topic: m.topic[f.topic as keyof typeof m.topic], source: f.source, ...f[locale],
  }));
  const tasted = new Set(club.wines.flatMap((w) => w.varieties));
  const made = club.varieties
    .filter((v) => v.color && tasted.has(v.name))
    .flatMap((v): Card[] => {
      const cards: Card[] = [];
      // "Tinta Barroca: red or white?" teaches nothing.
      if (!/\btint[ao]\b/.test(fold(v.name)))
        cards.push({ id: `color:${v.id}`, topic: m.topic.grapes, q: m.colorQ(v.name), a: m.color[v.color!] });
      if (v.regions) cards.push({ id: `region:${v.id}`, topic: m.topic.grapes, q: m.regionQ(v.name), a: v.regions });
      return cards;
    });
  return [...written, ...made];
}
