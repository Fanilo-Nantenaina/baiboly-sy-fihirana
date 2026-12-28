import type { Profile } from "../../domain/types";
import type { Tab } from "./model";

/** Les onglets de la barre ; « Rehetra » n’en est pas un. */
export type DockTab = Exclude<Tab, "menu">;

const TABS: DockTab[] = ["ask", "bible", "hymns", "sunday", "liturgy"];

export const tabsOf = ({ liturgy }: Profile) => TABS.filter((tab) => tab !== "liturgy" || liturgy);

/** Onglet d’ouverture, `last` pour reprendre où l’on était ; l’accueil si l’Église choisie ne l’a pas. */
export function openingTab(chosen: Tab | "last", profile: Profile, last?: Tab): Tab {
  const wanted = chosen === "last" ? last : chosen;
  return tabsOf(profile).find((tab) => tab === wanted) ?? "ask";
}
