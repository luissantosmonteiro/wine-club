/** A string that is already safe HTML. */
export class Html {
  readonly value: string;
  constructor(value: string) {
    this.value = value;
  }
  toString() {
    return this.value;
  }
}
type Part = Html | string | number | null | undefined | false | Part[];

const ESC: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
const render = (p: Part): string =>
  p === null || p === undefined || p === false ? ""
  : Array.isArray(p) ? p.map(render).join("")
  : p instanceof Html ? p.value
  : String(p).replace(/[&<>"']/g, (c) => ESC[c]!);

/** Template tag: every inserted value is escaped, unless it came from html`` itself. */
export const html = (s: TemplateStringsArray, ...parts: Part[]): Html =>
  new Html(s.reduce((out, chunk, i) => out + render(parts[i - 1]) + chunk));
