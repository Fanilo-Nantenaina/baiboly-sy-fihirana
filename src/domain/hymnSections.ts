import type { HymnSection, HymnSummary } from "./types";

export interface HymnGroup {
  section: HymnSection | null;
  opensPart: boolean;
  hymns: HymnSummary[];
}

export function groupBySection(hymns: HymnSummary[]): HymnGroup[] {
  const groups: HymnGroup[] = [];
  for (const hymn of hymns) {
    const last = groups.at(-1);
    const samePart = last?.section?.part === hymn.section?.part;
    if (last && samePart && last.section?.title === hymn.section?.title) {
      last.hymns.push(hymn);
    } else {
      groups.push({
        section: hymn.section,
        opensPart: hymn.section !== null && !samePart,
        hymns: [hymn],
      });
    }
  }
  return groups;
}
