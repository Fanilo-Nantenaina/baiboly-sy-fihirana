import type { CalendarDate } from "./types";

export const MONTHS = [
  "Janoary",
  "Febroary",
  "Martsa",
  "Aprily",
  "Mey",
  "Jona",
  "Jolay",
  "Aogositra",
  "Septambra",
  "Oktobra",
  "Novambra",
  "Desambra",
];

const WEEKDAYS = ["Alahady", "Alatsinainy", "Talata", "Alarobia", "Alakamisy", "Zoma", "Sabotsy"];

export interface Month {
  year: number;
  month: number;
}

export function plusMonths({ year, month }: Month, months: number): Month {
  const index = year * 12 + month - 1 + months;
  return { year: Math.floor(index / 12), month: (index % 12) + 1 };
}

export const formatMonth = ({ year, month }: Month) => `${MONTHS[month - 1]} ${year}`;

export const formatDate = (date: CalendarDate) => `${date.day} ${formatMonth(date)}`;

export const weekday = ({ year, month, day }: CalendarDate) =>
  WEEKDAYS[new Date(year, month - 1, day).getDay()];

export const formatDay = (date: CalendarDate) => `${weekday(date)} ${formatDate(date)}`;

/** « 27 Desambra » */
export const formatDayOfMonth = ({ day, month }: CalendarDate) => `${day} ${MONTHS[month - 1]}`;
