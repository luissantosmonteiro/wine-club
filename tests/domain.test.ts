import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { addDays, queue, review, today } from "../src/domain/leitner.ts";
import { formatDate, LOCALES, pickLocale } from "../src/i18n/index.ts";
import { buildQuiz } from "../src/domain/quiz.ts";
import { seeded, shuffle } from "../src/domain/random.ts";
import { canonicalGrape, jaccard, similarWines } from "../src/domain/similar.ts";
import { countBy, searchWines, season, topRated } from "../src/domain/stats.ts";
import type { Club } from "../src/domain/types.ts";

// A frozen snapshot, so new tastings never break the tests.
const club = JSON.parse(readFileSync("practice/data/club.json", "utf8")) as Club;
const all = { text: "", type: "", country: "" };

describe("season", () => {
  it("matches the figures on the original club page", () => {
    const s = season(club, "2026");
    expect([s.events.length, s.bottles, s.wines.length]).toEqual([11, 58, 57]);
    expect(countBy(s.wines.flatMap((w) => w.varieties))[0]).toEqual(["Touriga Nacional", 9]);
    expect(countBy(s.wines.map((w) => w.regionBase)).slice(0, 2)).toEqual([["Douro", 14], ["Alentejo", 13]]);
    expect(new Set(s.wines.map((w) => w.country)).size).toBe(10);
  });
  it("every event points at wines that exist", () => {
    const ids = new Set(club.wines.map((w) => w.id));
    expect(club.events.flatMap((e) => e.wines).filter((id) => !ids.has(id))).toEqual([]);
    expect(ids.size).toBe(club.wines.length);
  });
});

describe("search", () => {
  it("ignores accents and case, and needs every word", () => {
    const { wines } = season(club, "all");
    expect(searchWines(wines, { ...all, text: "MOUCHAO" }).map((w) => w.id)).toEqual(["mouchao-2017"]);
    expect(searchWines(wines, { ...all, text: "baga bairrada" }).length).toBeGreaterThan(3);
    expect(searchWines(wines, { ...all, text: "baga xyz" })).toEqual([]);
  });
  it("leaves wines with few votes out of the ranking", () => {
    expect(topRated(club.wines, 1000, 99).every((w) => w.vivino.count! >= 1000)).toBe(true);
  });
});

describe("similar", () => {
  it("jaccard", () => {
    expect(jaccard(new Set(["a", "b"]), new Set(["b", "c"]))).toBeCloseTo(1 / 3);
    expect(jaccard(new Set(), new Set())).toBe(0);
  });
  it("sees Aragonez, Tinta Roriz and Tempranillo as one grape", () => {
    const aalto = club.wines.find((w) => w.id === "aalto-2022")!;
    const near = similarWines(aalto, club.wines, 120).map((x) => x.wine.id);
    expect(near).toContain("mestre-lucas-reserva-aragonez-2023");
    expect(near).not.toContain("aalto-2022");
  });
});

describe("leitner", () => {
  it("moves up on right, back to box 1 on wrong, and stops at 5", () => {
    let s = review(undefined, true, "2026-01-01");
    expect(s).toEqual({ box: 1, due: "2026-01-02" });
    s = review(s, true, "2026-01-02");
    expect(s).toEqual({ box: 2, due: "2026-01-05" });
    expect(review(s, false, "2026-01-05")).toEqual({ box: 1, due: "2026-01-06" });
    expect(review({ box: 5, due: "2026-01-01" }, true, "2026-01-01").box).toBe(5);
  });
  it("crosses months, leap days and summer time", () => {
    expect(addDays("2028-02-28", 1)).toBe("2028-02-29");
    expect(addDays("2026-03-28", 2)).toBe("2026-03-30");
    expect(today(new Date(2026, 0, 5, 0, 30))).toBe("2026-01-05");
  });
  it("queues due cards before new ones", () => {
    const p = { a: { box: 1, due: "2026-01-09" }, b: { box: 2, due: "2026-01-02" }, c: { box: 1, due: "2026-02-01" } };
    expect(queue(["a", "b", "c", "d", "e"], p, "2026-01-10", 1)).toEqual(["b", "a", "d"]);
    expect(queue(["a", "d"], p, "2026-01-10", -2)).toEqual(["a"]);
  });
});

describe("quiz", () => {
  it("is well formed for every year and many seeds", () => {
    for (const m of Object.values(LOCALES)) for (const y of ["2025", "2026", "all"])
      for (let s = 0; s < 40; s++) {
        const quiz = buildQuiz(club, y, m, seeded(s));
        expect(quiz).toHaveLength(12);
        for (const q of quiz) {
          expect(new Set(q.options).size).toBe(q.options.length);
          expect(q.options[q.answer]).toBeTruthy();
          // "Tinta Roriz" must never be a wrong answer next to "Tempranillo"
          if (q.kind === "grape")
            expect(new Set(q.options.map(canonicalGrape)).size).toBe(q.options.length);
        }
      }
  });
  it("does not crash without data", () => {
    expect(buildQuiz({ updated: "", events: [], wines: [], varieties: [] }, "all", LOCALES.en, seeded(1))).toEqual([]);
  });
  it("shuffle keeps every item", () => {
    expect(shuffle([1, 2, 3, 4, 5], seeded(3)).sort()).toEqual([1, 2, 3, 4, 5]);
  });
});

describe("locales", () => {
  it("picks the saved language, then the browser's, then English", () => {
    expect(pickLocale("pt", ["en-GB"])).toBe("pt");
    expect(pickLocale(null, ["fr-FR", "pt-BR", "en"])).toBe("pt");
    expect(pickLocale("xx", ["fr"])).toBe("en");
    expect(pickLocale("toString", [])).toBe("en");
  });
  it("formats dates per language without shifting the day", () => {
    expect(formatDate("2026-03-05", LOCALES.en, { day: "numeric", month: "long" })).toBe("5 March");
    expect(formatDate("2026-03-05", LOCALES.pt, { day: "numeric", month: "long" })).toBe("5 de março");
  });
});
