import type { Club, Wine } from "../domain/types.ts";
import type { Locale, Messages } from "../i18n/index.ts";
import type { UserData } from "../store.ts";
import { html, type Html } from "./html.ts";

export interface Ctx {
  club: Club;
  wine: Map<string, Wine>;
  user: UserData;
  save(): void;
  year: string;
  setYear(y: string): void;
  locale: Locale;
  m: Messages;
  toast(message: string): void;
  refresh(): void; // draw the current screen again
}

/** A view fills `root`. `arg` is what follows the route name in the address. */
export type View = (ctx: Ctx, root: HTMLElement, arg: string) => void;

export const $ = <T extends HTMLElement>(root: ParentNode, sel: string): T => {
  const el = root.querySelector<T>(sel);
  if (!el) throw new Error(`Missing element: ${sel}`);
  return el;
};

/** Runs `fn` when something matching `sel` inside `root` is clicked. */
export const onClick = (root: HTMLElement, sel: string, fn: (el: HTMLElement) => void): void =>
  root.addEventListener("click", (ev) => {
    const el = (ev.target as Element).closest<HTMLElement>(sel);
    if (el && root.contains(el)) fn(el);
  });

export const typeName = (m: Messages, w: Wine): string => m.type[w.type ?? "unknown"];
export const countryName = (m: Messages, c: string): string => m.country[c] ?? c;

export const yearPicker = (ctx: Ctx, years: string[]): Html => html`
  <div class="years" role="group" aria-label="${ctx.m.app.year}">
    ${[...years, "all"].map((y) => html`<button data-year="${y}" aria-pressed="${String(y === ctx.year)}">${y === "all" ? ctx.m.app.all : y}</button>`)}
  </div>`;

export const stars = (m: Messages, w: Wine): Html | false =>
  w.vivino.rating !== null && html`<span class="star" title="${m.wines.vivinoRating}">★ ${w.vivino.rating.toFixed(1)}</span>`;

export const dot = (w: Wine): Html => html`<i class="dot ${w.type ?? "none"}"></i>`;

export const wineLink = (m: Messages, w: Wine, detail: string = w.producer): Html => html`
  <li><a class="row" href="#/wine/${w.id}">${dot(w)}<span><b>${w.name}</b>${detail && html`<small>${detail}</small>`}</span>${stars(m, w)}</a></li>`;

export const bars = (rows: [string, number][], unit: (n: number) => string): Html => {
  const max = Math.max(1, ...rows.map((r) => r[1]));
  return html`<ul class="bars">${rows.map(([k, n]) => html`
    <li><span>${k}</span><i style="--w:${(n / max) * 100}%"></i><b aria-label="${unit(n)}">${n}</b></li>`)}</ul>`;
};
