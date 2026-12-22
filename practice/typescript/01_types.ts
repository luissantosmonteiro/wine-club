// Kata 01, worked example: how many wines of each type?
import { readFileSync } from "node:fs";

interface Wine { type: string | null }
const club = JSON.parse(readFileSync(process.argv[2]!, "utf8")) as { wines: Wine[] };

const counts = new Map<string, number>();
for (const w of club.wines) {
  const type = w.type ?? "unknown";
  counts.set(type, (counts.get(type) ?? 0) + 1);
}
const rows = [...counts].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1));
console.log(JSON.stringify(rows));
