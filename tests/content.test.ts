import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import plan from "../src/content/plan.json";
import { buildDeck } from "../src/domain/deck.ts";
import { review } from "../src/domain/leitner.ts";
import { similarWines } from "../src/domain/similar.ts";
import { countBy } from "../src/domain/stats.ts";
import type { Club } from "../src/domain/types.ts";
import { LOCALES, type Locale } from "../src/i18n/index.ts";
import { notesToMarkdown, parseUserData } from "../src/store.ts";
import { html } from "../src/ui/html.ts";

const read = (p: string) => JSON.parse(readFileSync(p, "utf8"));
const club = read("practice/data/club.json") as Club;

describe("content", () => {
  it.each(Object.keys(LOCALES) as Locale[])("cards in %s have a unique id, a topic, a question and an answer", (locale) => {
    const deck = buildDeck(club, locale);
    expect(new Set(deck.map((c) => c.id)).size).toBe(deck.length);
    expect(deck.every((c) => c.q && c.a && c.topic)).toBe(true);
    expect(deck.map((c) => c.id)).toEqual(buildDeck(club, "en").map((c) => c.id));
  });
  it("every wine in the plan exists", () => {
    const ids = new Set(club.wines.map((w) => w.id));
    expect(plan.flatMap((w) => w.wines).filter((id) => !ids.has(id))).toEqual([]);
  });
});

// The Python solutions wrote these files. The app must agree with them.
describe("kata answers agree with the app", () => {
  it("02 attendance", () => {
    const mine = new Map(countBy(club.events.flatMap((e) => e.attendees)));
    expect(mine).toEqual(new Map(read("practice/expected/02_attendance.json")));
  });
  it("06 similar", () => {
    const mouchao = club.wines.find((w) => w.id === "mouchao-2017")!;
    const mine = similarWines(mouchao, club.wines, 5).map((x) => [x.wine.id, Number(x.score.toFixed(3))]);
    expect(mine).toEqual(read("practice/expected/06_similar.json"));
  });
  it("07 leitner", () => {
    const state: Record<string, ReturnType<typeof review>> = {};
    for (const r of read("practice/data/reviews.json")) state[r.card] = review(state[r.card], r.right, r.day);
    const mine = Object.keys(state).sort().map((k) => [k, state[k]!.box, state[k]!.due]);
    expect(mine).toEqual(read("practice/expected/07_leitner.json"));
  });
});

describe("user data", () => {
  const note = { rating: 4, look: "", nose: "limão", palate: "", learned: "", updated: "2026-12-22" };
  it("survives a round trip and drops broken entries", () => {
    const d = { version: 1, progress: { a: { box: 2, due: "2026-01-01" }, b: { box: 99, due: "x" } }, notes: { w: note }, done: ["1:app", 3] };
    const out = parseUserData(JSON.stringify(d));
    expect(out).toEqual({ version: 1, progress: { a: d.progress.a }, notes: { w: note }, done: ["1:app"], intro: { day: "", count: 0 } });
    expect(parseUserData(JSON.stringify(out))).toEqual(out);
  });
  it("rejects files that are not a backup", () => {
    for (const bad of ["{}", "[]", "null", '{"version":2}', "nope"]) expect(() => parseUserData(bad)).toThrow();
  });
  it("exports Markdown without empty fields", () => {
    const md = notesToMarkdown({ version: 1, progress: {}, notes: { w: note }, done: [], intro: { day: "", count: 0 } }, () => "Baga 2019", LOCALES.en);
    expect(md).toBe("## [[Baga 2019]]\n- Rating: 4/5\n- Nose: limão\n- Date: 2026-12-22\n");
  });
});

it("html escapes everything it did not create itself", () => {
  expect(html`<b title="${'"x'}">${"<script>"}${[html`<i>ok</i>`, false, null, 0]}</b>`.value)
    .toBe('<b title="&quot;x">&lt;script&gt;<i>ok</i>0</b>');
});
