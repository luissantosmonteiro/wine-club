import type { Wine } from "./types.ts";

/** The synonyms that matter for this cellar: one grape, several names on labels. */
const SYNONYMS: Record<string, string> = {
  "Tinta Roriz": "Tempranillo",
  Aragonez: "Tempranillo",
  "Tinta Amarela": "Trincadeira",
  "Maria Gomes": "Fernão Pires",
};
export const canonicalGrape = (name: string): string => SYNONYMS[name] ?? name;

/** Traits of a wine as a set, so two wines can be compared as sets. */
export function traits(w: Wine): Set<string> {
  const t = new Set(w.varieties.map((v) => `grape:${canonicalGrape(v)}`));
  if (w.type) t.add(`type:${w.type}`);
  if (w.style) t.add(`style:${w.style}`);
  if (w.regionBase) t.add(`region:${w.regionBase}`);
  return t;
}

/** Jaccard index: shared traits divided by all traits. 0 = nothing, 1 = identical. */
export function jaccard(a: Set<string>, b: Set<string>): number {
  const shared = a.intersection(b).size;
  const all = a.size + b.size - shared;
  return all === 0 ? 0 : shared / all;
}

export function similarWines(target: Wine, wines: Wine[], n = 3): { wine: Wine; score: number }[] {
  const t = traits(target);
  return wines
    .filter((w) => w.id !== target.id)
    .map((wine) => ({ wine, score: jaccard(t, traits(wine)) }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || a.wine.id.localeCompare(b.wine.id))
    .slice(0, n);
}
