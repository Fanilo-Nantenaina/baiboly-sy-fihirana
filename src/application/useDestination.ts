import { useEffect } from "react";
import { api } from "../infrastructure/api";
import { takeDestination } from "../infrastructure/device";
import { today } from "./calendar";
import { report } from "./journal";
import type { Location } from "./navigation/model";
import { useNavigation } from "./navigation/store";
import { verseLocation } from "./navigation/verse";

async function placeOf(destination: string | null): Promise<Location | null> {
  if (destination === "sunday") return { tab: "sunday" };
  if (destination !== "verse") return null;
  const verse = await api.dailyVerse(today());
  return verse && verseLocation(verse.entry);
}

/** Ouvre la page demandée par un widget ou un rappel. */
export function useDestination() {
  const { go } = useNavigation();
  useEffect(() => {
    const follow = async () => {
      if (document.visibilityState !== "visible") return;
      const place = await placeOf(await takeDestination());
      if (place) go(place);
    };
    const visit = () => void follow().catch(report);
    visit();
    document.addEventListener("visibilitychange", visit);
    return () => document.removeEventListener("visibilitychange", visit);
  }, []);
}
