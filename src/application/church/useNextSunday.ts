import { knownReadings } from "../../domain/sunday";
import { api } from "../../infrastructure/api";
import { UNKNOWN_SERIES } from "../settings/model";
import { useAsync } from "../useAsync";
import { useToday } from "../useNow";
import { useChurch } from "./store";
import { useSeries } from "./useSeries";

/** Le dimanche ou la fête qui vient, avec les lectures connues. */
export function useNextSunday() {
  const { revision } = useChurch();
  const series = useSeries();
  const setting = series ?? UNKNOWN_SERIES;
  const day = useToday();
  const sunday = useAsync(() => api.sunday(day, "forward", setting), [day, setting, revision]).data;
  return (
    sunday && {
      celebration: sunday.celebration,
      readings: knownReadings(sunday, series !== null),
    }
  );
}
