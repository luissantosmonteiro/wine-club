import { countBy, mostRated, season, topRated, yearsOf } from "../../domain/stats.ts";
import type { Wine } from "../../domain/types.ts";
import { fullDate } from "../../i18n/index.ts";
import { bars, countryName, onClick, typeName, wineLink, yearPicker, type View } from "../context.ts";
import { html } from "../html.ts";

export const stats: View = (ctx, root) => {
  const { m } = ctx;
  const t = m.stats;
  const s = season(ctx.club, ctx.year);
  const w = s.wines;
  const rated = w.filter((x) => x.vivino.rating !== null).length;
  const byWines = (values: string[], max = 10) => bars(countBy(values.filter(Boolean)).slice(0, max), m.count.wines);
  const list = (wines: Wine[]) => html`<ul class="wines">${wines.map((x) =>
    wineLink(m, x, m.count.ratings(x.vivino.count!.toLocaleString(m.dateLocale))))}</ul>`;
  root.innerHTML = html`
    <section class="page">
      <h1>${m.nav.stats}</h1>
      ${yearPicker(ctx, yearsOf(ctx.club))}
      <div class="grid">
        <div><h2>${t.byType}</h2>${byWines(w.map((x) => typeName(m, x)))}</div>
        <div><h2>${t.byRegion}</h2>${byWines(w.map((x) => x.regionBase), 8)}</div>
        <div><h2>${t.byGrape}</h2>${byWines(w.flatMap((x) => x.varieties), 8)}</div>
        <div><h2>${t.byCountry}</h2>${byWines(w.map((x) => countryName(m, x.country)))}</div>
        <div><h2>${t.attendance}</h2>${bars(countBy(s.events.flatMap((e) => e.attendees)), m.count.tastings)}</div>
        <div><h2>${t.topRated}</h2>${list(topRated(w))}</div>
        <div><h2>${t.mostRated}</h2>${list(mostRated(w))}</div>
      </div>
      <p class="meta">${t.note(rated, w.length, fullDate(ctx.club.updated, m))}</p>
    </section>`.value;
  onClick(root, "[data-year]", (b) => ctx.setYear(b.dataset.year!));
};
