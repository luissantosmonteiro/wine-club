# Katas

One problem, several languages, real data from the club. The checker compares your answer with the expected one.

```sh
python3 practice/check.py python 02     # one kata
python3 practice/check.py all           # everything you have written
python3 practice/check.py --db          # makes practice/build/club.db, to explore with sqlite3
```

Create a file that starts with the kata number, such as `practice/sql/02_attendance.sql`. The program gets the path of `club.json` as its first argument and prints a JSON list of rows. For SQL, one `SELECT` is enough.

| Kata | Question | Rows | Trains |
|---|---|---|---|
| 01 | How many wines of each type? No type counts as `unknown`. | `[type, n]`, n desc, type asc | Reading JSON, grouping. **Solved in every language.** |
| 02 | How many tastings did each member attend? | `[member, n]`, n desc, member asc | Nested lists, `JOIN` |
| 03 | The 3 grapes in the most wines in 2025 and in 2026. A wine counts once per year. | `[year, grape, n]`, year asc, n desc, grape asc | Sets, window functions |
| 04 | The 5 pairs of grapes most often in the same wine. | `[a, b, n]` with a < b, n desc, a, b | Combinations, self join |
| 05 | The longest run of consecutive tastings of each member, by date. | `[member, n]`, n desc, member asc | State, gaps and islands |
| 06 | The 5 wines most similar to `mouchao-2017`. | `[id, index]` with 3 decimals, index desc, id asc | Jaccard index |
| 07 | Final state of the cards in `data/reviews.json` (next to `club.json`). | `[card, box, date]`, card asc | Dates, state machine |

**Text order:** by Unicode code point, with no language rules.

**Kata 06:** the traits of a wine are its grapes, `type`, `style` and `regionBase`, ignoring empty ones. Tinta Roriz and Aragonez count as Tempranillo, Tinta Amarela as Trincadeira, Maria Gomes as Fernão Pires. Index = shared traits divided by all the traits of both. In the database, `regionBase` is the column `region`.

**Kata 07:** right moves a card up one box (a new card goes to box 1, the top is 5), wrong sends it to box 1. The waits are 1, 3, 7, 14 and 30 days. There is no SQL version, because the reviews are not in the database.

## Languages

| Language | Why | You need |
|---|---|---|
| SQL | Thinking in sets, up to window functions | Python |
| Python | The shortest path from a question to an answer | Python 3.10+ |
| TypeScript | The language of the app: types over JSON | Node 22.18+ |
| Swift | Compiled, with optionals and value types | Swift |
| C# | LINQ, and a common language at work | .NET 10 |
| Go | Explicit errors, a small language | Go |
| Rust | Ownership. Leave it for last. Add `rust` to `LANGS` in `check.py`. | Rust |

Solutions are in `solutions/`, in Python. Try first. The data is a frozen copy, so the answers do not change with each new tasting.
