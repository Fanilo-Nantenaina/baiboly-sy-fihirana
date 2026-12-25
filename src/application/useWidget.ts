import { useEffect } from "react";
import { api } from "../infrastructure/api";
import { takeDestination } from "../infrastructure/device";
import { useChurch } from "./church/store";
import { useSeries } from "./church/useSeries";
import { useNavigation } from "./navigation/store";
import { useToday } from "./useNow";

/** Alimente le widget de l’écran d’accueil et ouvre la page qu’il demande. */
export function useWidget() {
  const series = useSeries();
  const day = useToday();
  const { profile, revision } = useChurch();
  const { go } = useNavigation();

  useEffect(() => {
    api.publishAgenda(day, series).catch(console.error);
  }, [day, series, profile, revision]);

  useEffect(() => {
    const follow = async () => {
      if (document.visibilityState !== "visible") return;
      if ((await takeDestination()) === "sunday") go({ tab: "sunday" });
    };
    follow();
    document.addEventListener("visibilitychange", follow);
    return () => document.removeEventListener("visibilitychange", follow);
  }, []);
}
