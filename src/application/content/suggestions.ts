import { api } from "../../infrastructure/api";
import { useSeries } from "../church/useSeries";
import { useAsync } from "../useAsync";
import { useHour, useToday } from "../useNow";

export function useDailyVerse() {
  const day = useToday();
  return useAsync(() => api.dailyVerse(day), [day]).data;
}

/** Chants du temps de l’Église et de l’heure, renouvelés avec eux. */
export function useMomentHymns() {
  const day = useToday();
  const hour = useHour();
  return useAsync(() => api.suggestions(day, hour), [day, hour]).data ?? [];
}

/** Ce qui se rapproche d’un texte, et les jours où il se lit. */
export function useRelated(query: string) {
  const series = useSeries();
  const day = useToday();
  const related = useAsync(() => api.related(query), [query]).data ?? [];
  const celebrations =
    useAsync(() => api.celebrations(query, day, series), [query, day, series]).data ?? [];
  return { related, celebrations };
}
