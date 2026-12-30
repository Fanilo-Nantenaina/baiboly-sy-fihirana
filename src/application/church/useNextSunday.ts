import { useToday } from "../useNow";
import { useSunday } from "./readings";

/** Le dimanche ou la fête qui vient, avec les lectures connues. */
export const useNextSunday = () => useSunday({ from: useToday(), direction: "forward" }).data;
