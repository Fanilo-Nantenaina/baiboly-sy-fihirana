import type { Profile } from "../../domain/types";
import type { Tab } from "./model";

interface TabLabel {
  tab: Tab;
  label: string;
}

const TABS: TabLabel[] = [
  { tab: "ask", label: "Hitady" },
  { tab: "bible", label: "Baiboly" },
  { tab: "hymns", label: "Fihirana" },
  { tab: "sunday", label: "Alahady" },
  { tab: "liturgy", label: "Litorjia" },
];

export const tabsOf = ({ liturgy }: Profile) =>
  TABS.filter(({ tab }) => tab !== "liturgy" || liturgy);

/** Onglet d’ouverture, `last` pour reprendre où l’on était ; l’accueil si l’Église choisie ne l’a pas. */
export function openingTab(chosen: Tab | "last", profile: Profile, last?: Tab): Tab {
  const wanted = chosen === "last" ? last : chosen;
  return tabsOf(profile).find(({ tab }) => tab === wanted)?.tab ?? "ask";
}
