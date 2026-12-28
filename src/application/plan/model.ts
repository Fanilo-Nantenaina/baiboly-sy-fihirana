import type { PlanPace, PlanProgress, PlanScope, PlanStep } from "../../domain/types";
import type { Location } from "../navigation/model";

export type ScopeKind = "bible" | "OT" | "NT" | "book";

export const SCOPES: ScopeKind[] = ["bible", "OT", "NT", "book"];

export type PaceKind = "year" | "half" | "quarter" | "chapters";

export const PACES: PaceKind[] = ["year", "half", "quarter", "chapters"];

const DAYS = { year: 365, half: 182, quarter: 91 };

export const CHAPTER_LIMITS = { min: 1, max: 10, step: 1 };

export function scopeOf(kind: ScopeKind, book: string): PlanScope {
  if (kind === "bible") return { type: "bible" };
  if (kind === "book") return { type: "book", value: book };
  return { type: "testament", value: kind };
}

export function paceOf(kind: PaceKind, chapters: number): PlanPace {
  if (kind === "chapters") return { type: "chapters_per_day", value: chapters };
  return { type: "days", value: DAYS[kind] };
}

export interface NumberedStep extends PlanStep {
  index: number;
}

export function numbered(plan: PlanProgress): NumberedStep[] {
  return plan.steps.map((step, index) => ({ ...step, index }));
}

/** Prochaine étape non lue après celle-ci, sinon la première restée de côté. */
export function nextUnread(plan: PlanProgress, after: number): NumberedStep | null {
  const unread = numbered(plan).filter((step) => !step.done && step.index !== after);
  return unread.find((step) => step.index > after) ?? unread[0] ?? null;
}

export function readingOf(step: PlanStep): Location {
  return { tab: "menu", page: "plan", query: step.query };
}
