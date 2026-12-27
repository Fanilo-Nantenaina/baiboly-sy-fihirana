import { knownReadings } from "../../domain/sunday";
import { useToday } from "../useNow";
import { useSunday } from "./readings";
import { useSeries } from "./useSeries";

/** Le dimanche ou la fête qui vient, avec les lectures connues. */
export function useNextSunday() {
  const series = useSeries();
  const sunday = useSunday({ from: useToday(), direction: "forward" }).data;
  return (
    sunday && {
      celebration: sunday.celebration,
      readings: knownReadings(sunday, series !== null),
    }
  );
}
