import type { PlanProgress } from "../../domain/types";
import type { Words } from "./catalogs";

type PlanWords = Words["plan"];

/** Le moteur garde le titre d’un plan en malgache ; celui d’un seul livre est le nom du livre. */
const KEPT: Record<string, keyof PlanWords["titles"]> = {
  "Baiboly manontolo": "bible",
  "Testamenta Taloha": "OT",
  "Testamenta Vaovao": "NT",
};

export const planTitle = (title: string, { titles }: PlanWords): string =>
  title in KEPT ? titles[KEPT[title]] : title;

/** Avancement en une ligne, ou ce que le plan propose. */
export const planOutline = (plan: PlanProgress | null, words: PlanWords): string =>
  plan ? `${planTitle(plan.title, words)} · ${plan.done} / ${plan.steps.length}` : words.outline;
