import { useEffect, useState } from "react";
import { useArrivals } from "../../application/useArrivals";

const PATIENCE_MS = 400;

/** Dit qu’un texte est en route, si l’attente se remarque. */
export function ArrivalNotice() {
  const state = useArrivals();
  const waiting = state?.waiting ?? false;
  const [shown, setShown] = useState(false);
  useEffect(() => {
    if (!waiting) return setShown(false);
    const timer = setTimeout(() => setShown(true), PATIENCE_MS);
    return () => clearTimeout(timer);
  }, [waiting]);
  return (
    <div className="arrival" role="status" data-visible={shown} data-stalled={state?.stalled}>
      <i className="arrival__drops" aria-hidden="true" />
      {state?.stalled
        ? "Tsy misy aterineto. Ho avy ny soratra rehefa miverina."
        : "Alaina ny soratra…"}
    </div>
  );
}
