import { useEffect } from "react";
import { api } from "../infrastructure/api";
import { setReminders } from "../infrastructure/device";
import { useChurch } from "./church/store";
import { useSeries } from "./church/useSeries";
import { useSettings } from "./settings/store";
import { useToday } from "./useNow";

/** Tient à jour ce que l’app montre sans être ouverte : widgets et rappels. */
export function useOutside() {
  const series = useSeries();
  const day = useToday();
  const { profile, revision } = useChurch();
  const { reminders } = useSettings().settings;

  useEffect(() => {
    api.publishAgenda(day, series).catch(console.error);
  }, [day, series, profile, revision]);

  useEffect(() => setReminders(reminders), [reminders.eve, reminders.verse]);
}
