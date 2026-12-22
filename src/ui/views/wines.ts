import { today } from "../../domain/leitner.ts";
import { similarWines } from "../../domain/similar.ts";
import { countBy, searchWines, season } from "../../domain/stats.ts";
import type { WineType } from "../../domain/types.ts";
import { fullDate } from "../../i18n/index.ts";
import { $, countryName, stars, typeName, wineLink, type View } from "../context.ts";
import { html } from "../html.ts";

// Kept while the app is open, so going back from a wine keeps the search.
const filter = { text: "", type: "", country: "" };

export const wines: View = (ctx, root) => {
  const { m } = ctx;
  const t = m.wines;
  const all = season(ctx.club, "all").wines.sort((a, b) => a.name.localeCompare(b.name, "pt"));
  const types = countBy(all.flatMap((w) => w.type ?? []));
  const countries = countBy(all.map((w) => w.country).filter(Boolean));
  root.innerHTML = html`
    <section class="page">
      <h1>${m.nav.wines}</h1>
      <form class="tools" role="search">
        <input name="text" type="search" placeholder="${t.search}" aria-label="${t.searchLabel}" value="${filter.text}" />
        <select name="type" aria-label="${t.type}"><option value="">${t.allTypes}</option>
          ${types.map(([k, n]) => html`<option value="${k}">${m.type[k as WineType]} (${n})</option>`)}</select>
        <select name="country" aria-label="${t.country}"><option value="">${t.allCountries}</option>
          ${countries.map(([k, n]) => html`<option value="${k}">${countryName(m, k)} (${n})</option>`)}</select>
      </form>
      <p class="meta" id="count" role="status"></p>
      <ul class="wines cols" id="list"></ul>
    </section>`.value;
  const form = $<HTMLFormElement>(root, "form");
  $<HTMLSelectElement>(form, "[name=type]").value = filter.type;
  $<HTMLSelectElement>(form, "[name=country]").value = filter.country;

  const draw = () => {
    const found = searchWines(all, filter);
    $(root, "#count").textContent = t.found(found.length, m.count.wines(all.length));
    $(root, "#list").innerHTML = (found.length
      ? html`${found.map((w) => wineLink(m, w, [w.producer, w.region].filter(Boolean).join(" · ")))}`
      : html`<li class="empty">${t.none}</li>`).value;
  };
  form.addEventListener("submit", (e) => e.preventDefault());
  form.addEventListener("input", () => {
    const f = new FormData(form);
    filter.text = String(f.get("text"));
    filter.type = String(f.get("type"));
    filter.country = String(f.get("country"));
    draw();
  });
  draw();
};

export const wine: View = (ctx, root, id) => {
  const { m } = ctx;
  const t = m.wines;
  const w = ctx.wine.get(id);
  if (!w) {
    root.innerHTML = html`<section class="page"><h1>${t.notFound}</h1><p><a href="#/wines">${t.seeAll}</a></p></section>`.value;
    return;
  }
  const events = ctx.club.events.filter((e) => e.wines.includes(id));
  const note = ctx.user.notes[id];
  const known = new Map(ctx.club.varieties.map((v) => [v.name, v.id]));
  const facts: [string, string | number | null][] = [
    [t.producer, w.producer], [t.vintage, w.year], [t.type, typeName(m, w)], [t.style, w.style && m.style[w.style]],
    [t.clubRating, w.clubRating],
    [t.origin, [w.region, countryName(m, w.country)].filter(Boolean).join(", ")],
  ];
  const field = (name: "look" | "nose" | "palate" | "learned", label: string, hint: string) => html`
    <label>${label}<textarea name="${name}" rows="2" placeholder="${hint}">${note?.[name]}</textarea></label>`;

  root.innerHTML = html`
    <section class="page narrow">
      <p class="back"><a href="#/wines">← ${m.nav.wines}</a></p>
      <h1>${w.name}</h1>
      <dl>
        ${facts.filter(([, v]) => v).map(([k, v]) => html`<dt>${k}</dt><dd>${v}</dd>`)}
        ${w.varieties.length > 0 && html`<dt>${t.grapes}</dt><dd>${w.varieties.map((v, i) => html`${i > 0 && ", "}${known.has(v) ? html`<a href="#/grape/${known.get(v)}">${v}</a>` : v}`)}</dd>`}
        ${w.vivino.rating !== null && html`<dt>Vivino</dt><dd>${stars(m, w)} ${m.count.ratings((w.vivino.count ?? 0).toLocaleString(m.dateLocale))}${w.vivino.scope === "all" && `, ${t.allVintages}`}</dd>`}
        ${events.length > 0 && html`<dt>${t.tasted}</dt><dd>${events.map((e) => html`<div>${fullDate(e.date, m)}, ${e.host ?? e.location}</div>`)}</dd>`}
      </dl>
      ${w.vivino.url && html`<p><a href="${w.vivino.url}" target="_blank" rel="noopener noreferrer">${t.openVivino}</a></p>`}

      <h2>${t.yourTasting}</h2>
      <form class="note">
        <fieldset><legend>${t.rating}</legend><div class="rate">
          ${[1, 2, 3, 4, 5].map((n) => html`<label><input type="radio" name="rating" value="${n}" ${note?.rating === n && "checked"} /><span>${n}</span></label>`)}
        </div></fieldset>
        ${field("look", t.look, t.lookHint)}
        ${field("nose", t.nose, t.noseHint)}
        ${field("palate", t.palate, t.palateHint)}
        ${field("learned", t.learned, t.learnedHint)}
        <button class="primary">${t.save}</button>
        ${note && html`<p class="meta">${t.savedOn(fullDate(note.updated, m))}</p>`}
      </form>

      <h2>${t.similar}</h2>
      <p class="meta">${t.similarHelp}</p>
      <ul class="wines">${similarWines(w, ctx.club.wines).map((x) => wineLink(m, x.wine, t.shared(Math.round(x.score * 100))))}</ul>
    </section>`.value;

  $<HTMLFormElement>(root, ".note").addEventListener("submit", (ev) => {
    ev.preventDefault();
    const f = new FormData(ev.target as HTMLFormElement);
    const get = (k: string) => String(f.get(k) ?? "").trim();
    ctx.user.notes[id] = {
      rating: Number(f.get("rating") ?? 0), look: get("look"), nose: get("nose"),
      palate: get("palate"), learned: get("learned"), updated: today(),
    };
    ctx.save();
    ctx.toast(t.saved);
  });
};
