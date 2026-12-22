import type { Progress } from "./domain/leitner.ts";
import type { Messages } from "./i18n/index.ts";

/** Everything the user creates. It lives only in this browser. */
export interface Note {
  rating: number; // 1..5, 0 = none
  look: string;
  nose: string;
  palate: string;
  learned: string;
  updated: string;
}
export interface UserData {
  version: 1;
  progress: Progress;
  notes: Record<string, Note>;
  done: string[]; // finished steps of the plan
  intro: { day: string; count: number }; // new cards already shown on that day
}

// Every site of one GitHub user shares the same storage, so the key has a prefix.
const KEY = "wineclub:user";
const empty = (): UserData => ({ version: 1, progress: {}, notes: {}, done: [], intro: { day: "", count: 0 } });

const isObject = (x: unknown): x is Record<string, unknown> =>
  typeof x === "object" && x !== null && !Array.isArray(x);

/** Checks a backup before trusting it. Throws when it is not one of ours. */
export function parseUserData(text: string): UserData {
  const d: unknown = JSON.parse(text);
  if (!isObject(d) || d.version !== 1 || !isObject(d.progress) || !isObject(d.notes) || !Array.isArray(d.done))
    throw new Error("Not a Wine Club backup");
  const out = empty();
  for (const [id, s] of Object.entries(d.progress))
    if (isObject(s) && Number.isInteger(s.box) && Number(s.box) >= 1 && Number(s.box) <= 5 &&
        /^\d{4}-\d{2}-\d{2}$/.test(String(s.due)))
      out.progress[id] = { box: Number(s.box), due: String(s.due) };
  const text_ = (x: unknown) => (typeof x === "string" ? x : "");
  for (const [id, n] of Object.entries(d.notes))
    if (isObject(n))
      out.notes[id] = {
        rating: Math.min(5, Math.max(0, Number(n.rating) || 0)),
        look: text_(n.look), nose: text_(n.nose), palate: text_(n.palate),
        learned: text_(n.learned), updated: text_(n.updated),
      };
  out.done = d.done.filter((x): x is string => typeof x === "string");
  if (isObject(d.intro) && typeof d.intro.day === "string" && Number.isInteger(d.intro.count))
    out.intro = { day: d.intro.day, count: Number(d.intro.count) };
  return out;
}

export function load(): UserData {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? parseUserData(raw) : empty();
  } catch {
    return empty();
  }
}

/** Returns false when the browser refuses (private mode, no space). */
export function save(d: UserData): boolean {
  try {
    localStorage.setItem(KEY, JSON.stringify(d));
    return true;
  } catch {
    return false;
  }
}

/** Notes as Markdown, to paste into the Obsidian wine notes. */
export function notesToMarkdown(d: UserData, nameOf: (id: string) => string, m: Messages): string {
  return Object.entries(d.notes)
    .map(([id, n]) =>
      [`## [[${nameOf(id)}]]`,
        n.rating && `- ${m.wines.rating}: ${n.rating}/5`, n.look && `- ${m.wines.look}: ${n.look}`, n.nose && `- ${m.wines.nose}: ${n.nose}`,
        n.palate && `- ${m.wines.palate}: ${n.palate}`, n.learned && `- ${m.wines.learned}: ${n.learned}`, `- ${m.wines.date}: ${n.updated}`,
      ].filter(Boolean).join("\n"))
    .join("\n\n") + "\n";
}
