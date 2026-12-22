import { shuffle } from "./random.ts";
import { canonicalGrape } from "./similar.ts";
import { countBy, season, topRated, type Count } from "./stats.ts";
import { formatDate, type Messages } from "../i18n/index.ts";
import type { Club } from "./types.ts";

export interface Question {
  kind: string;
  text: string;
  options: string[];
  answer: number;
  why: string;
}

/**
 * Builds questions from the data, so answers never go stale.
 * A question is only asked when its answer is unique: ties are skipped.
 */
export function buildQuiz(club: Club, year: string, m: Messages, rnd: () => number, n = 12): Question[] {
  const { events, wines, bottles } = season(club, year);
  const t = m.quiz;
  const when = t.when(year);
  const country = (c: string) => m.country[c] ?? c;
  const out: Question[] = [];

  const ask = (kind: string, text: string, right: string, pool: string[], why: string) => {
    const wrong = shuffle([...new Set(pool)].filter((x) => x !== right), rnd).slice(0, 3);
    if (wrong.length < 2) return;
    const options = shuffle([right, ...wrong], rnd);
    out.push({ kind, text, options, answer: options.indexOf(right), why });
  };
  const askTop = (kind: string, text: string, counts: Count[], unit: (n: number) => string) => {
    const [first, second] = counts;
    if (!first || !second || first[1] === second[1]) return;
    ask(kind, text, first[0], counts.slice(1, 7).map((c) => c[0]),
      t.topWhy(first[0], unit(first[1]), second[0], second[1]));
  };

  askTop("top-grape", t.topGrape(when), countBy(wines.flatMap((w) => w.varieties)), m.count.wines);
  askTop("top-region", t.topRegion(when), countBy(wines.map((w) => w.regionBase).filter(Boolean)), m.count.wines);
  askTop("top-producer", t.topProducer(when), countBy(wines.map((w) => w.producer).filter(Boolean)), m.count.wines);
  askTop("top-guest", t.topGuest(when), countBy(events.flatMap((e) => e.attendees)), m.count.tastings);
  askTop("biggest-night", t.biggestNight(when),
    bestNight(events.flatMap((e) => (e.host ? [[e.host, e.wines.length] as Count] : []))), m.count.bottles);

  if (bottles > 0) {
    const near = [0.6, 0.8, 1.25, 1.5].map((f) => String(Math.round(bottles * f)));
    ask("bottles", t.bottles(when), String(bottles), near,
      t.bottlesWhy(m.count.bottles(bottles), m.count.tastings(events.length), wines.length));
  }

  const dated = wines.filter((w) => w.year !== null).sort((a, b) => a.year! - b.year!);
  if (dated[0] && dated[0].year !== dated[1]?.year) {
    ask("oldest", t.oldest(when), dated[0].name, dated.slice(1, 8).map((w) => w.name),
      t.oldestWhy(dated[0].name, dated[0].producer));
  }
  const [best, next] = topRated(wines, 25, 2);
  if (best && next && best.vivino.rating !== next.vivino.rating) {
    ask("best", t.best(when), best.name,
      topRated(wines, 25, 9).slice(1).map((w) => w.name), t.bestWhy(best.name, best.vivino.rating!));
  }

  const themes = countBy(events.map((e) => e.theme));
  for (const e of events.filter((e) => e.host && e.theme)) {
    if (themes.find(([t]) => t === e.theme)?.[1] !== 1) continue; // same theme twice
    ask("host", t.host(m.theme[e.theme] ?? e.theme, formatDate(e.date, m, { month: "long", year: "numeric" })), e.host!,
      events.flatMap((x) => x.host ?? []), t.hostWhy(e.host!, e.attendees.join(", ")));
  }
  const grapes = [...new Set(wines.flatMap((w) => w.varieties))];
  const regions = [...new Set(wines.map((w) => w.regionBase).filter(Boolean))];
  for (const w of wines) {
    const grape = w.varieties[0];
    if (grape && w.varieties.length === 1 && !w.name.toLowerCase().includes(grape.toLowerCase())) {
      ask("grape", t.grape(w.name), grape, grapes.filter((g) => canonicalGrape(g) !== canonicalGrape(grape)), `${grape}, ${w.region || country(w.country)}.`);
    }
    if (w.regionBase && !w.name.includes(w.regionBase)) {
      ask("region", t.region(w.name), w.regionBase, regions, [w.region, country(w.country)].filter(Boolean).join(", ") + ".");
    }
  }

  // Club questions first in the draw, then a mix of the many wine questions.
  const club8 = shuffle(out.slice(0, 8), rnd).slice(0, Math.ceil(n / 2));
  const rest = shuffle(out.filter((q) => !club8.includes(q)), rnd);
  return shuffle([...club8, ...rest].slice(0, n), rnd);
}

/** Each host's biggest night, biggest first. */
function bestNight(nights: Count[]): Count[] {
  const m = new Map<string, number>();
  for (const [host, k] of nights) m.set(host, Math.max(m.get(host) ?? 0, k));
  return [...m].sort((a, b) => b[1] - a[1]);
}
