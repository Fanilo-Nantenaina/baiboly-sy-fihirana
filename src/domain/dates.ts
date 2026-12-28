import { capitalized } from "./text";
import type { CalendarDate } from "./types";

export interface Month {
  year: number;
  month: number;
}

export function plusMonths({ year, month }: Month, months: number): Month {
  const index = year * 12 + month - 1 + months;
  return { year: Math.floor(index / 12), month: (index % 12) + 1 };
}

export interface CalendarNames {
  months: string[];
  /** À partir du dimanche. */
  weekdays: string[];
  /** Le premier du mois, quand il se dit autrement que « 1 ». */
  first?: string;
}

/** Les dates écrites dans une langue. */
export function calendarIn({ months, weekdays, first = "1" }: CalendarNames) {
  const dayOfMonth = ({ day, month }: CalendarDate) =>
    `${day === 1 ? first : day} ${months[month - 1]}`;
  const date = (it: CalendarDate) => `${dayOfMonth(it)} ${it.year}`;
  const weekday = ({ year, month, day }: CalendarDate) =>
    weekdays[new Date(year, month - 1, day).getDay()];
  return {
    months: months.map(capitalized),
    /** « Desambra 2026 » */
    month: ({ year, month }: Month) => `${capitalized(months[month - 1])} ${year}`,
    /** « 27 Desambra » */
    dayOfMonth,
    /** « 27 Desambra 2026 » */
    date,
    /** « Alahady » */
    weekday,
    /** « Alahady 27 Desambra 2026 » */
    day: (it: CalendarDate) => `${weekday(it)} ${date(it)}`,
  };
}
