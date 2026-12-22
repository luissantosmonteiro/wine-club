# How to learn with this project

## The loop

1. **Taste.** Write your note on the wine's page before you read the label or the Vivino rating.
2. **Recall.** Ten minutes of cards, five times a week. Answer from memory before you turn the card.
3. **Build.** One kata and one change to the app every week.
4. **Give back.** Export your tastings as Markdown (Learn, "Tastings for Obsidian") and paste them into the vault notes. The next export brings the vault back into the app.

Step 4 turns tastings into knowledge that stays. 17 grapes still have no notes. Filling in one a week, in your own words, is real study.

## One week, about 3 h 30

| What | Time |
|---|---|
| Cards | 5 × 10 min |
| Kata: last week's in another language, or the next one | 60 min |
| A feature in the app, with a test | 75 min |
| A careful tasting, then writing it from memory the next day | 25 min |

In a busy week, keep the cards and 30 minutes of code. This split is a proposal, not the result of a study.

## What research says

| Technique | What is known | In the app |
|---|---|---|
| Recall instead of rereading | Among the best supported techniques (d ≈ 0.74), mostly for facts | Cards and quiz always show the answer |
| Spacing | Also among the best supported (d ≈ 0.85) | Leitner boxes, at most 10 new cards a day |
| Worked examples | Help at the start (g ≈ 0.48) | Kata 01 is solved in every language |
| Explaining to yourself | Helps (g ≈ 0.55) | The "What I learned" field |
| One problem in several languages | **No controlled study found.** A reasonable bet. The risk is code that looks alike but behaves differently. | One checker for all languages |
| Training your nose | Improves vocabulary and telling wines apart more than raw sensitivity | The app does not promise a level |

These figures come from different kinds of study, some read only as abstracts, so do not use them to rank the techniques.

**Using AI:** in a trial with 52 engineers, those who used AI scored 50% on a later quiz, against 67% for those who coded by hand. Anthropic, which sells AI, ran the study. A 2026 preprint meta-analysis found no significant effect. A practical rule: try first, ask for hints, and do not delegate the code you want to learn.

## A blind tasting at the club

1. The host buys, covers and numbers the bottles, and does not score.
2. Five or six wines, one of them repeated in secret.
3. Everyone tastes in a different order, within the same colour.
4. In silence: write structure, aromas, a guess and a score. Only then talk.
5. Reveal. The gap between your two scores for the repeated wine says more about your progress than the scores do.

Adapted from the OIV's 2025 standard for wine competitions. The adaptation to a group of friends is ours.

## Where to learn more

- [Wines of Portugal Academy](https://formacao.viniportugal.pt/): free, six modules with tests. Needs an account.
- [IVV, map of the regions](https://www.ivv.gov.pt/regioes-vitivinicolas/mapa-das-regioes/): the best source of facts on the 14 regions, in Portuguese.
- [IVDP, Port wine](https://www.ivdp.pt/en/wines/port-wines/introduction/): styles and categories.
- [Exercism](https://exercism.org/tracks): free exercises in all these languages.
- WSET: the plan has about the volume of Level 2 (28 h), but does not prepare you for the exam. The WSET tasting card is copyrighted, so the app uses its own.

**Careful:** some common claims do not match the IVV data for 2024. The most planted grape in Vinho Verde is Loureiro (24%), not Vinhão (12%). In Alentejo the most planted white is Antão Vaz. Touriga Franca covers 29% of the Douro, not a fifth.

## Ideas for later

- Replace Leitner with [ts-fsrs](https://github.com/open-spaced-repetition/ts-fsrs), a better scheduler. Its API changed in version 6, so many tutorials are out of date.
- Scores per member in a blind tasting, with median and spread.
- Wine similarity in Rust, compiled to WebAssembly.
- SQLite in the browser, to run the SQL katas inside the app.
