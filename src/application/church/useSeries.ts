import type { SeriesSetting } from "../../domain/types";
import { useSettings } from "../settings/store";
import { useChurch } from "./store";

/** Série choisie par le lecteur, sinon celle que suit son Église. */
export function useSeries(): SeriesSetting | null {
  const { series } = useSettings().settings;
  const { profile } = useChurch();
  return series ?? profile.lectionary.series ?? null;
}
