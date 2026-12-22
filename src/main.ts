import "@fontsource/dm-serif-display/latin-400.css";
import "@fontsource/dm-serif-display/latin-ext-400.css";
import "@fontsource-variable/figtree/wght.css";
import "./style.css";
import { registerSW } from "virtual:pwa-register";
import { yearsOf } from "./domain/stats.ts";
import type { Club } from "./domain/types.ts";
import { isLocale, LOCALES, pickLocale, type Messages } from "./i18n/index.ts";
import { load, save } from "./store.ts";
import type { Ctx, View } from "./ui/context.ts";
import { html } from "./ui/html.ts";
import { events } from "./ui/views/events.ts";
import { grape, grapes } from "./ui/views/grapes.ts";
import { cards, learn, planView, quiz } from "./ui/views/learn.ts";
import { stats } from "./ui/views/stats.ts";
import { wine, wines } from "./ui/views/wines.ts";

type Tab = "events" | "wines" | "grapes" | "stats" | "learn";
interface Route { view: View; tab: Tab; title(m: Messages): string }
const TABS: Tab[] = ["events", "wines", "grapes", "stats", "learn"];
const ROUTES: Record<string, Route> = {
  events: { view: events, tab: "events", title: (m) => m.nav.events },
  wines: { view: wines, tab: "wines", title: (m) => m.nav.wines },
  wine: { view: wine, tab: "wines", title: (m) => m.screen.wine },
  grapes: { view: grapes, tab: "grapes", title: (m) => m.nav.grapes },
  grape: { view: grape, tab: "grapes", title: (m) => m.screen.grape },
  stats: { view: stats, tab: "stats", title: (m) => m.nav.stats },
  learn: { view: learn, tab: "learn", title: (m) => m.nav.learn },
  cards: { view: cards, tab: "learn", title: (m) => m.screen.cards },
  quiz: { view: quiz, tab: "learn", title: (m) => m.screen.quiz },
  plan: { view: planView, tab: "learn", title: (m) => m.screen.plan },
};

/** Small choices, kept when the browser allows it. */
const remember = {
  get(key: string): string | null {
    try { return localStorage.getItem(`wineclub:${key}`); } catch { return null; }
  },
  set(key: string, value: string): void {
    try { localStorage.setItem(`wineclub:${key}`, value); } catch { /* it just won't be remembered */ }
  },
};

const el = <T extends HTMLElement>(sel: string): T => document.querySelector<T>(sel)!;
const main = el("#main");
const nav = el("#nav");
const toastBox = el("#toast");
const language = el<HTMLSelectElement>("#language");

let locale = pickLocale(remember.get("locale"), navigator.languages);
let m: Messages = LOCALES[locale];
let redraw = () => {};

let timer = 0;
function toast(message: string, action?: { label: string; run: () => void }): void {
  clearTimeout(timer);
  toastBox.replaceChildren(message);
  if (action) {
    const b = Object.assign(document.createElement("button"), { textContent: action.label, onclick: action.run });
    toastBox.append(b);
  }
  toastBox.hidden = false;
  if (!action) timer = window.setTimeout(() => (toastBox.hidden = true), 3000);
}

/** Everything in index.html that has words. */
function drawFrame(): void {
  document.documentElement.lang = locale;
  el("#skip").textContent = m.app.skip;
  el("#photo").ariaLabel = m.app.photo;
  el("#photo button").ariaLabel = m.app.close;
  nav.ariaLabel = m.nav.label;
  language.ariaLabel = m.app.language;
}

function start(club: Club): void {
  const years = yearsOf(club);
  const saved = remember.get("year");
  const ctx: Ctx = {
    club,
    wine: new Map(club.wines.map((w) => [w.id, w])),
    user: load(),
    save: () => { if (!save(ctx.user)) toast(m.app.saveFailed); },
    year: saved && (saved === "all" || years.includes(saved)) ? saved : (years[0] ?? "all"),
    setYear: (y) => {
      ctx.year = y;
      remember.set("year", y);
      show();
      main.querySelector<HTMLElement>(`[data-year="${y}"]`)?.focus({ preventScroll: true });
    },
    locale,
    m,
    toast,
    refresh: () => show(),
  };

  function show(): void {
    const [, name = "", arg = ""] = location.hash.split("/");
    const route = (Object.hasOwn(ROUTES, name) && ROUTES[name]) || ROUTES.events!;
    ctx.locale = locale;
    ctx.m = m;
    document.title = `${route.title(m)} · Wine Club`;
    nav.innerHTML = html`${TABS.map((t) => html`<a href="#/${t}" ${t === route.tab && "aria-current=page"}>${m.nav[t]}</a>`)}`.value;
    // A fresh element per screen: listeners of the previous screen go away with it.
    const root = document.createElement("div");
    main.replaceChildren(root);
    route.view(ctx, root, safeDecode(arg));
  }
  redraw = show;
  window.addEventListener("hashchange", () => {
    show();
    window.scrollTo(0, 0);
    main.focus({ preventScroll: true });
  });
  show();
}

function safeDecode(s: string): string {
  try { return decodeURIComponent(s); } catch { return s; }
}

language.innerHTML = html`${Object.entries(LOCALES).map(([k, x]) => html`<option value="${k}" lang="${k}">${x.localeName}</option>`)}`.value;
language.value = locale;
language.addEventListener("change", () => {
  if (!isLocale(language.value)) return;
  locale = language.value;
  m = LOCALES[locale];
  remember.set("locale", locale);
  drawFrame();
  // Keep a tasting note that is typed but not saved yet.
  const typed = main.querySelector<HTMLFormElement>("form.note");
  const values = typed && new FormData(typed);
  redraw();
  const form = main.querySelector<HTMLFormElement>("form.note");
  if (form && values)
    for (const [name, value] of values)
      (form.elements.namedItem(name) as HTMLTextAreaElement | RadioNodeList).value = String(value);
});
el("#skip").addEventListener("click", (e) => { e.preventDefault(); main.focus(); });
drawFrame();

const update = registerSW({
  onNeedRefresh: () => toast(m.app.updateReady, { label: m.app.update, run: () => void applyUpdate() }),
  onOfflineReady: () => toast(m.app.offlineReady),
});

/**
 * The library reloads only pages that a service worker already controls. On a
 * first visit there is none yet, so wait for the new worker and reload here.
 */
async function applyUpdate(): Promise<void> {
  const waiting = (await navigator.serviceWorker.getRegistration())?.waiting;
  if (!waiting) return location.reload();
  waiting.addEventListener("statechange", () => {
    if (waiting.state === "activated") location.reload();
  });
  await update(true);
}

try {
  const r = await fetch("data/club.json");
  if (!r.ok) throw new Error(String(r.status));
  start((await r.json()) as Club);
} catch (err) {
  console.error(err);
  redraw = () => {
    main.innerHTML = html`<section class="page"><h1>${m.app.noData}</h1><p>${m.app.noDataHelp}</p><p><a href="./">${m.app.retry}</a></p></section>`.value;
  };
  redraw();
}
