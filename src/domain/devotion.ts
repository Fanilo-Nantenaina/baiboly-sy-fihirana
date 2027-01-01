import { isList, isRecord, isText } from "./shape";
import type { Devotion } from "./types";

const isNumber = (value: unknown) => typeof value === "number";

export const isDevotion = (kept: unknown): kept is Devotion =>
  isRecord(kept) &&
  isRecord(kept.date) &&
  [kept.date.year, kept.date.month, kept.date.day].every(isNumber) &&
  isText(kept.title) &&
  isText(kept.page) &&
  isList(kept.links) &&
  kept.links.every((link) => isRecord(link) && isText(link.query) && isText(link.label));
