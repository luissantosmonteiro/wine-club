/** Leitner boxes. Right: up one box. Wrong: back to box 1. Higher box, longer wait. */
export const INTERVALS = [1, 3, 7, 14, 30] as const; // days, for boxes 1 to 5

export interface CardState {
  box: number; // 1..5
  due: string; // YYYY-MM-DD
}
export type Progress = Record<string, CardState>;

/** Calendar maths in UTC, so summer time never shifts a day. */
export function addDays(day: string, n: number): string {
  const d = new Date(`${day}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** Today on the user's own calendar. */
export function today(now = new Date()): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}`;
}

export function review(state: CardState | undefined, right: boolean, day: string): CardState {
  const box = right ? Math.min((state?.box ?? 0) + 1, INTERVALS.length) : 1;
  return { box, due: addDays(day, INTERVALS[box - 1]!) };
}

export const NEW_PER_DAY = 10;

/** Due reviews first (oldest due date first), then up to `maxNew` unseen cards. */
export function queue(ids: string[], progress: Progress, day: string, maxNew = NEW_PER_DAY): string[] {
  const due = ids
    .filter((id) => progress[id] && progress[id].due <= day)
    .sort((a, b) => progress[a]!.due.localeCompare(progress[b]!.due));
  return [...due, ...ids.filter((id) => !progress[id]).slice(0, Math.max(0, maxNew))];
}
