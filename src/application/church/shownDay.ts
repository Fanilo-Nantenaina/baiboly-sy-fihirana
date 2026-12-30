import { isRecord, isText } from "../../domain/shape";
import type { CalendarDate, Direction } from "../../domain/types";
import { toInputDate } from "../calendar";

/** Jour d’où l’on cherche le dimanche à montrer, et le jour où on l’a demandé. */
export interface ShownDay {
  from: CalendarDate;
  direction: Direction;
  asked: string;
}

const isDate = (stored: unknown) =>
  isRecord(stored) &&
  [stored.year, stored.month, stored.day].every((part) => typeof part === "number");

export const isShownDay = (stored: unknown) =>
  isRecord(stored) &&
  isDate(stored.from) &&
  isText(stored.asked) &&
  ["forward", "backward"].includes(String(stored.direction));

export const shownFrom = (
  from: CalendarDate,
  today: CalendarDate,
  direction: Direction = "forward",
): ShownDay => ({ from, direction, asked: toInputDate(today) });

/** La date feuilletée se garde ; celle qui était à venir et qui est passée laisse la suivante. */
export function stillShown(kept: ShownDay | null, today: CalendarDate): ShownDay {
  if (!kept) return shownFrom(today, today);
  const from = toInputDate(kept.from);
  const elapsed = from >= kept.asked && from < toInputDate(today);
  return elapsed ? shownFrom(today, today) : kept;
}
