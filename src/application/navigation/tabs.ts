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

/** Barre toujours visible : les onglets, puis le menu de tout le reste. */
export const barOf = (profile: Profile): TabLabel[] => [
  ...tabsOf(profile),
  { tab: "menu", label: "Menio" },
];

/** Onglet d’ouverture, ou l’accueil si l’Église choisie ne l’a pas. */
export const openingTab = (chosen: Tab, profile: Profile): Tab =>
  tabsOf(profile).some(({ tab }) => tab === chosen) ? chosen : "ask";
