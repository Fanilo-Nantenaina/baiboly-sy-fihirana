import type { CalendarDate } from "../domain/types";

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

function fromDate(date: Date): CalendarDate {
  return { year: date.getFullYear(), month: date.getMonth() + 1, day: date.getDate() };
}

export function today(): CalendarDate {
  return fromDate(new Date());
}

export function plusDays({ year, month, day }: CalendarDate, days: number): CalendarDate {
  return fromDate(new Date(year, month - 1, day + days));
}

export function toInputDate({ year, month, day }: CalendarDate): string {
  return [year, String(month).padStart(2, "0"), String(day).padStart(2, "0")].join("-");
}

export function fromInputDate(value: string): CalendarDate | null {
  const [year, month, day] = value.split("-").map(Number);
  return year >= 1900 && month && day ? { year, month, day } : null;
}

export function formatDate(date: CalendarDate): string {
  return `${date.day} ${MONTHS[date.month - 1]} ${date.year}`;
}
