/** Lowercase and strip accents, so "Dão" matches "dao". */
export const fold = (s: string): string =>
  s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
