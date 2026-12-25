import { useMemo, useSyncExternalStore } from "react";
import { fromInputDate, toInputDate, today } from "./calendar";

function onReturn(notify: () => void) {
  document.addEventListener("visibilitychange", notify);
  return () => document.removeEventListener("visibilitychange", notify);
}

/** Jour courant, relu quand l’application revient à l’écran : elle peut y rester des semaines. */
export function useToday() {
  const day = useSyncExternalStore(onReturn, () => toInputDate(today()));
  return useMemo(() => fromInputDate(day) ?? today(), [day]);
}

export function useHour() {
  return useSyncExternalStore(onReturn, () => new Date().getHours());
}
