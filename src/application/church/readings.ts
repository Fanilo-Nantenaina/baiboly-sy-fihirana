import type { Month } from "../../domain/dates";
import type { CalendarDate } from "../../domain/types";
import { api } from "../../infrastructure/api";
import { toInputDate } from "../calendar";
import { UNKNOWN_SERIES } from "../settings/model";
import { useAsync } from "../useAsync";
import { useToday } from "../useNow";
import type { ShownDay } from "./shownDay";
import { useChurch } from "./store";
import { useSeries } from "./useSeries";

/** Le dimanche ou la fête le plus proche de `from`, dans la série choisie. */
export function useSunday({ from, direction }: Pick<ShownDay, "from" | "direction">) {
  const setting = useSeries() ?? UNKNOWN_SERIES;
  const { revision } = useChurch();
  return useAsync(
    () => api.sunday(from, direction, setting),
    [toInputDate(from), direction, setting, revision],
  );
}

/** `null` : aucun mois n’est montré. */
export function useMonth(month: Month | null) {
  const series = useSeries();
  const { revision } = useChurch();
  return (
    useAsync(
      () => (month ? api.month(month.year, month.month, series) : Promise.resolve([])),
      [month?.year, month?.month, series, revision],
    ).data ?? []
  );
}

export function useLectionaryYears() {
  const series = useSeries();
  const today = useToday();
  const { revision } = useChurch();
  return useAsync(() => api.lectionaryYears(today, series), [today, series, revision]);
}

export function useLectionaryYear(year: string | undefined) {
  const series = useSeries();
  const { revision } = useChurch();
  return useAsync(
    () => (year ? api.lectionaryYear(Number(year), series) : Promise.resolve([])),
    [year, series, revision],
  );
}

/** Thèmes où choisir un chant pour ce jour. */
export function useHymnThemes(day: CalendarDate) {
  const series = useSeries();
  const { revision } = useChurch();
  return (
    useAsync(() => api.hymnThemes(day, series), [toInputDate(day), series, revision]).data ?? []
  );
}

export const useLiturgy = () => useAsync(api.liturgy, []);

export const loadLiturgy = () => api.liturgy();

export const loadRite = (id: string) => api.rite(id);
