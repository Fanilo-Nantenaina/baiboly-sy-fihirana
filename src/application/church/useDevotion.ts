import { useEffect, useState } from "react";
import { isDevotion } from "../../domain/devotion";
import type { CalendarDate, Devotion } from "../../domain/types";
import { api } from "../../infrastructure/api";
import { readStored, writeIfPossible } from "../../infrastructure/storage";
import { toInputDate } from "../calendar";
import { report } from "../journal";
import { useToday } from "../useNow";
import { useChurch } from "./store";

const KEY = "baiboly.devotion";

/** Le site ne publie celle du jour qu’au matin : d’ici là, on ne l’interroge pas à chaque retour. */
const PATIENCE_MS = 30 * 60_000;

let answeredAt = -Infinity;
let asking: Promise<Devotion> | undefined;

const kept = () => readStored<Devotion>(KEY, isDevotion);

async function asked(day: CalendarDate): Promise<Devotion> {
  const devotion = await api.latestDevotion(day);
  answeredAt = Date.now();
  writeIfPossible(KEY, devotion);
  return devotion;
}

/** Celle du jour, demandée seulement si l’appareil ne l’a pas encore. */
async function renewed(day: CalendarDate): Promise<Devotion | null> {
  const known = kept();
  const isToday = known !== null && toInputDate(known.date) === toInputDate(day);
  if (isToday || Date.now() - answeredAt < PATIENCE_MS) return known;
  asking ??= asked(day).finally(() => (asking = undefined));
  return asking;
}

/** La méditation du jour ou, sans réseau, la dernière reçue. */
export function useDevotion(): Devotion | null {
  const isPublished = useChurch().profile.devotion === true;
  const day = useToday();
  const [devotion, setDevotion] = useState(kept);
  useEffect(() => {
    if (!isPublished) return;
    let active = true;
    const follow = () => {
      if (document.visibilityState !== "visible") return;
      renewed(day).then((next) => active && setDevotion(next), report);
    };
    follow();
    document.addEventListener("visibilitychange", follow);
    window.addEventListener("online", follow);
    return () => {
      active = false;
      document.removeEventListener("visibilitychange", follow);
      window.removeEventListener("online", follow);
    };
  }, [isPublished, day]);
  return isPublished ? devotion : null;
}
