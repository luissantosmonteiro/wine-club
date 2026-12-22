import plan from "../../content/plan.json";
import { buildDeck } from "../../domain/deck.ts";
import { INTERVALS, NEW_PER_DAY, queue, review, today } from "../../domain/leitner.ts";
import { buildQuiz } from "../../domain/quiz.ts";
import { seeded } from "../../domain/random.ts";
import { yearsOf } from "../../domain/stats.ts";
import { notesToMarkdown, parseUserData, type UserData } from "../../store.ts";
import { $, bars, dot, onClick, yearPicker, type View } from "../context.ts";
import { html } from "../html.ts";

const STEPS = ["wine", "code", "app"] as const;

/** How many new cards are still allowed today. */
const newLeft = (user: UserData, day: string): number =>
  NEW_PER_DAY - (user.intro.day === day ? user.intro.count : 0);

export const learn: View = (ctx, root) => {
  const { m, user } = ctx;
  const t = m.learn;
  const deck = buildDeck(ctx.club, ctx.locale);
  const due = queue(deck.map((c) => c.id), user.progress, today(), newLeft(user, today())).length;
  const boxes = INTERVALS.map((days, i): [string, number] => [
    t.box(i + 1, m.count.days(days)),
    deck.filter((c) => user.progress[c.id]?.box === i + 1).length,
  ]);
  const seen = deck.filter((c) => user.progress[c.id]).length;
  const notes = Object.keys(user.notes).length;
  root.innerHTML = html`
    <section class="page">
      <h1>${m.nav.learn}</h1>
      <div class="tiles">
        <a href="#/cards"><b>${m.screen.cards}</b><span>${due ? t.due(m.count.cards(due)) : t.nothingDue}</span></a>
        <a href="#/quiz"><b>${m.screen.quiz}</b><span>${t.quizHelp}</span></a>
        <a href="#/plan"><b>${t.planTitle}</b><span>${t.planDone(user.done.length, plan.length * STEPS.length)}</span></a>
      </div>
      <h2>${t.boxes}</h2>
      <p class="meta">${t.boxesHelp(seen, deck.length)}</p>
      ${bars(boxes, m.count.cards)}
      <h2>${t.data}</h2>
      <p class="meta">${t.dataHelp}</p>
      <div class="actions">
        <button data-do="backup">${t.backup}</button>
        <button data-do="restore">${t.restore}</button>
        <button data-do="markdown" ${notes === 0 && "disabled"}>${t.markdown(notes)}</button>
        <input type="file" accept="application/json,.json" hidden />
      </div>
    </section>`.value;

  const file = $<HTMLInputElement>(root, "input[type=file]");
  onClick(root, "[data-do]", (b) => {
    if (b.dataset.do === "backup") download(`wine-club-${today()}.json`, JSON.stringify(user, null, 1), "application/json");
    if (b.dataset.do === "restore") file.click();
    if (b.dataset.do === "markdown")
      download(`tastings-${today()}.md`, notesToMarkdown(user, (id) => ctx.wine.get(id)?.name ?? id, m), "text/markdown");
  });
  file.addEventListener("change", async () => {
    const f = file.files?.[0];
    if (!f) return;
    try {
      const d = parseUserData(await f.text());
      // Merge, so restoring an old copy never erases newer notes.
      for (const [id, n] of Object.entries(d.notes))
        if (!user.notes[id] || user.notes[id].updated < n.updated) user.notes[id] = n;
      for (const [id, s] of Object.entries(d.progress))
        if (!user.progress[id] || user.progress[id].due < s.due) user.progress[id] = s;
      user.done = [...new Set([...user.done, ...d.done])];
      ctx.save();
      ctx.refresh();
      ctx.toast(t.restored);
    } catch {
      ctx.toast(t.badFile);
    }
  });
};

function download(name: string, text: string, type: string): void {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = Object.assign(document.createElement("a"), { href: url, download: name });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const cards: View = (ctx, root) => {
  const { m, user } = ctx;
  const t = m.cards;
  const deck = new Map(buildDeck(ctx.club, ctx.locale).map((c) => [c.id, c]));
  const day = today();
  const todo = queue([...deck.keys()], user.progress, day, newLeft(user, day));
  const total = todo.length;
  let right = 0;
  root.innerHTML = html`<section class="page narrow"><p class="back"><a href="#/learn">← ${m.nav.learn}</a></p>
    <h1>${m.screen.cards}</h1><div class="card" id="card"></div></section>`.value;
  const box = $(root, "#card");

  const show = (open: boolean) => {
    const card = deck.get(todo[0] ?? "");
    if (!card) {
      box.innerHTML = html`<p class="q">${total ? t.done(right, total) : t.none}</p>
        ${right < total && html`<p class="meta">${t.missed}</p>`}<a class="primary" href="#/learn">${t.back}</a>`.value;
      return;
    }
    box.innerHTML = html`
      <p class="meta">${card.topic} · ${t.position(total - todo.length + 1, total)}</p>
      <p class="q">${card.q}</p>
      ${open
        ? html`<p class="a">${card.a}</p>
            ${card.source && html`<p class="meta"><a href="${card.source}" target="_blank" rel="noopener noreferrer">${m.app.source}</a></p>`}
            <div class="actions"><button data-grade="0">${t.wrong}</button><button class="primary" data-grade="1">${t.right}</button></div>`
        : html`<p class="meta">${t.hint}</p><button class="primary" data-flip>${t.flip}</button>`}`.value;
    box.querySelector<HTMLElement>(open ? "[data-grade='1']" : "[data-flip]")?.focus({ preventScroll: true });
  };
  onClick(box, "[data-flip]", () => show(true));
  onClick(box, "[data-grade]", (b) => {
    const id = todo.shift()!;
    const ok = b.dataset.grade === "1";
    if (ok) right++;
    if (!user.progress[id]) user.intro = { day, count: NEW_PER_DAY - newLeft(user, day) + 1 };
    user.progress[id] = review(user.progress[id], ok, day);
    ctx.save();
    show(false);
  });
  show(false);
};

export const quiz: View = (ctx, root) => {
  const { m } = ctx;
  const t = m.quiz;
  const questions = buildQuiz(ctx.club, ctx.year, m, seeded(Date.now()));
  const total = questions.length;
  let i = 0;
  let points = 0;
  root.innerHTML = html`<section class="page narrow"><p class="back"><a href="#/learn">← ${m.nav.learn}</a></p><h1>${m.screen.quiz}</h1>
    ${yearPicker(ctx, yearsOf(ctx.club))}<div class="card" id="card" aria-live="polite"></div></section>`.value;
  const box = $(root, "#card");

  const show = (picked?: number) => {
    const q = questions[i];
    if (!q) {
      const verdict = t.verdict[points >= total * 0.8 ? 2 : points >= total * 0.5 ? 1 : 0];
      box.innerHTML = html`<p class="q">${t.score(points, total)}</p><p>${verdict}</p><button class="primary" data-again>${t.again}</button>`.value;
      return;
    }
    const done = picked !== undefined;
    box.innerHTML = html`
      <p class="meta">${t.progress(i + 1, total, points)}</p>
      <p class="q">${q.text}</p>
      <div class="options">${q.options.map((o, k) => html`<button data-pick="${k}" ${done && "disabled"} class="${done && (k === q.answer ? "ok" : k === picked && "no")}">${o}</button>`)}</div>
      ${done && html`<p>${picked === q.answer ? t.right : t.wrong} ${q.why}</p><button class="primary" data-next>${i + 1 < total ? t.next : t.result}</button>`}`.value;
    if (done) $(box, "[data-next]").focus({ preventScroll: true });
  };
  onClick(root, "[data-year]", (b) => ctx.setYear(b.dataset.year!));
  onClick(box, "[data-pick]", (b) => {
    const k = Number(b.dataset.pick);
    if (k === questions[i]!.answer) points++;
    show(k);
  });
  onClick(box, "[data-next]", () => { i++; show(); });
  onClick(box, "[data-again]", () => ctx.refresh());
  show();
};

export const planView: View = (ctx, root) => {
  const { m, user } = ctx;
  const next = plan.findIndex((_, i) => STEPS.some((s) => !user.done.includes(`${i + 1}:${s}`)));
  root.innerHTML = html`
    <section class="page narrow">
      <p class="back"><a href="#/learn">← ${m.nav.learn}</a></p>
      <h1>${m.learn.planTitle}</h1>
      <p>${m.plan.intro}</p>
      <p class="meta">${m.plan.ai}</p>
      ${plan.map((week, i) => html`
        <details class="week" ${i === next && "open"}>
          <summary>${i + 1}. ${week[ctx.locale].title}</summary>
          ${STEPS.map((s) => {
            const id = `${i + 1}:${s}`;
            return html`<label class="step"><input type="checkbox" value="${id}" ${user.done.includes(id) && "checked"} /><span><b>${m.plan.step[s]}</b> ${week[ctx.locale][s]}</span></label>
              ${s === "wine" && week.wines.length > 0 && html`<p class="chips">${week.wines.map((w) => {
                const x = ctx.wine.get(w);
                return x && html`<a href="#/wine/${w}">${dot(x)}${x.name}</a>`;
              })}</p>`}`;
          })}
        </details>`)}
    </section>`.value;
  root.querySelector(".page")!.addEventListener("change", (ev) => {
    const el = ev.target as HTMLInputElement;
    user.done = user.done.filter((x) => x !== el.value);
    if (el.checked) user.done.push(el.value);
    ctx.save();
  });
};
