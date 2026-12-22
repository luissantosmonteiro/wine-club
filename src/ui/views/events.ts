import { season, yearsOf } from "../../domain/stats.ts";
import type { ClubEvent } from "../../domain/types.ts";
import { formatDate, fullDate } from "../../i18n/index.ts";
import { onClick, wineLink, yearPicker, type Ctx, type View } from "../context.ts";
import { html } from "../html.ts";

const card = (ctx: Ctx, e: ClubEvent) => {
  const { m } = ctx;
  const t = m.events;
  const wines = e.wines.flatMap((id) => ctx.wine.get(id) ?? []);
  const where = e.home ? t.atHome(e.home) : e.location;
  const title = (m.theme[e.theme] ?? e.theme) || where || t.fallback;
  const meta = [e.host && t.host(e.host), where !== title && where].filter(Boolean).join(" · ");
  const list = html`<ul class="wines">${wines.map((w) => wineLink(m, w))}</ul>`;
  return html`
    <article class="event">
      <time datetime="${e.date}"><b>${Number(e.date.slice(8))}</b>${formatDate(e.date, m, { month: "short" }).replace(".", "")} ${ctx.year === "all" && e.date.slice(0, 4)}</time>
      <div>
        <h2>${title}</h2>
        <p class="meta">${meta}</p>
        ${wines.length > 8
          ? html`<details><summary>${m.count.wines(wines.length)}</summary>${list}</details>`
          : wines.length ? list : html`<p class="empty">${t.noBottles}</p>`}
        <p class="people">${e.attendees.join(", ")}</p>
      </div>
      ${e.photos.length > 0 && html`<div class="photos">${e.photos.map((p) => html`
        <button data-photo="${p}" aria-label="${t.enlarge}"><img src="${p}" alt="${t.photoOf(fullDate(e.date, m))}" loading="lazy" /></button>`)}</div>`}
    </article>`;
};

export const events: View = (ctx, root) => {
  const { m } = ctx;
  const s = season(ctx.club, ctx.year);
  const countries = new Set(s.wines.map((w) => w.country).filter(Boolean)).size;
  root.innerHTML = html`
    <section class="hero">
      <h1>${ctx.year === "all" ? m.events.titleAll : m.events.title(ctx.year)}</h1>
      <p>${m.count.tastings(s.events.length)}, ${m.count.bottles(s.bottles)}, ${m.count.countries(countries)}. ${m.events.intro}</p>
      ${yearPicker(ctx, yearsOf(ctx.club))}
    </section>
    <section class="page">${s.events.map((e) => card(ctx, e))}</section>`.value;

  onClick(root, "[data-year]", (b) => ctx.setYear(b.dataset.year!));
  onClick(root, "[data-photo]", (b) => {
    const box = document.querySelector<HTMLDialogElement>("#photo")!;
    const img = box.querySelector("img")!;
    img.src = b.dataset.photo!;
    img.alt = b.querySelector("img")!.alt;
    box.showModal();
  });
};
