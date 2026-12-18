import { createContext, useContext } from "react";

export type Tab = "ask" | "bible" | "hymns" | "sunday" | "liturgy" | "settings";

export interface Navigation {
  tab: Tab;
  query: string;
  show: (tab: Tab) => void;
  open: (query: string) => void;
}

export const NavigationContext = createContext<Navigation | null>(null);

export function useNavigation(): Navigation {
  const navigation = useContext(NavigationContext);
  if (!navigation) throw new Error("NavigationContext missing");
  return navigation;
}
