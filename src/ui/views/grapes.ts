import { canonicalGrape } from "../../domain/similar.ts";
import { fold } from "../../domain/text.ts";
import type { Variety } from "../../domain/types.ts";
import { $, wineLink, type Ctx, type View } from "../context.ts";
import { html } from "../html.ts";

const winesWith = (ctx: Ctx, v: Variety) =>
  ctx.club.wines.filter((w) => w.varieties.some((x) => canonicalGrape(x) === canonicalGrape(v.name)));

export const grapes: View = (ctx, root) => {
  const { m } = ctx;
  const t = m.grapes;
  const all = ctx.club.varieties
    .map((v) => ({ v, n: winesWith(ctx, v).length }))
    .sort((a, b) => b.n - a.n || a.v.name.localeCompare(b.v.name, "pt"));
  root.innerHTML = html`
    <section class="page">
      <h1>${m.nav.grapes}</h1>
      <p class="meta">${t.help}</p>
      <form class="tools" role="search"><input type="search" placeholder="${t.search}" aria-label="${t.searchLabel}" /></form>
      <ul class="grapes" id="list"></ul>
    </section>`.value;
  const input = $<HTMLInputElement>(root, "input");
  const draw = () => {
    const q = fold(input.value.trim());
    const found = all.filter(({ v }) => fold([v.name, v.aka, v.regions, v.flavours].join(" ")).includes(q));
    $(root, "#list").innerHTML = (found.length
      ? html`${found.map(({ v, n }) => html`<li><a href="#/grape/${v.id}"><i class="dot ${v.color ?? "none"}"></i><b>${v.name}</b><small>${n ? m.count.wines(n) : t.untasted}</small></a></li>`)}`
      : html`<li class="empty">${t.none}</li>`).value;
  };
  $(root, "form").addEventListener("submit", (e) => e.preventDefault());
  input.addEventListener("input", draw);
  draw();
};

export const grape: View = (ctx, root, id) => {
  const { m } = ctx;
  const t = m.grapes;
  const v = ctx.club.varieties.find((x) => x.id === id);
  if (!v) {
    root.innerHTML = html`<section class="page"><h1>${t.notFound}</h1><p><a href="#/grapes">${t.seeAll}</a></p></section>`.value;
    return;
  }
  const wines = winesWith(ctx, v);
  const canon = canonicalGrape(v.name);
  const names = ctx.club.varieties.filter((x) => x.id !== v.id && canonicalGrape(x.name) === canon);
  const facts: [string, string | undefined][] = [
    [t.aka, v.aka], [t.origin, v.origin], [t.regions, v.regions], [t.flavours, v.flavours],
    ...Object.entries(v.profile ?? {}).map(([k, x]): [string, string] => [t.profile[k] ?? k, x]),
  ];
  // Grape notes are written in English, whatever the language of the app.
  root.innerHTML = html`
    <section class="page narrow">
      <p class="back"><a href="#/grapes">← ${m.nav.grapes}</a></p>
      <h1>${v.name}</h1>
      ${names.length > 0 && html`<p class="meta">${t.sameAs} ${names.map((x, i) => html`${i > 0 && ", "}<a href="#/grape/${x.id}">${x.name}</a>`)}.</p>`}
      ${v.about ? html`<p lang="en">${v.about}</p>` : html`<p class="empty">${t.empty}</p>`}
      <dl>${facts.filter(([, x]) => x).map(([k, x]) => html`<dt>${k}</dt><dd lang="en">${x}</dd>`)}</dl>
      ${v.source && html`<p><a href="${v.source}" target="_blank" rel="noopener noreferrer">${m.app.source}</a></p>`}
      <h2>${t.inClub}</h2>
      <ul class="wines">${wines.length ? wines.map((w) => wineLink(m, w)) : html`<li class="empty">${t.noneInClub}</li>`}</ul>
    </section>`.value;
};
