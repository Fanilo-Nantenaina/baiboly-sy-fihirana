import { loneRitesOf } from "../../domain/rites";
import { useAnnotations } from "../annotations/store";
import { toInputDate } from "../calendar";
import { useChurch } from "../church/store";
import { useNextSunday } from "../church/useNextSunday";
import { useWords } from "../language/store";
import { planOutline } from "../language/plan";
import { usePlan } from "../plan/store";
import { useShelf } from "../shelf/store";
import { useUpdates } from "../updates/store";
import { APP_VERSION, HAS_UPDATES } from "../../infrastructure/updates";
import type { Location, MenuEntry } from "./model";

export interface MenuItem {
  id: MenuEntry | "service" | "rite";
  title: string;
  detail?: string;
  /** Combien l’on y a rangé. */
  count?: number;
  /** Part déjà faite, de 0 à 1. */
  progress?: number;
  news?: boolean;
  to: Location;
}

const page = (page: MenuEntry): Location => ({ tab: "menu", page });

/** Tout ce qui n’a pas son onglet, dans l’ordre où l’on s’en sert ; les réglages et l’app elle-même ferment la marche. */
export function useMenu(): MenuItem[] {
  const words = useWords();
  const { pages } = words;
  const { profile } = useChurch();
  const { plan } = usePlan();
  const { favorites, history, collections } = useShelf();
  const { verses } = useAnnotations();
  const { release } = useUpdates();
  const celebration = useNextSunday()?.celebration;
  const service: MenuItem[] = celebration
    ? [
        {
          id: "service",
          title: pages.service,
          detail: `${celebration.name} · ${words.dates.day(celebration.date)}`,
          to: { tab: "sunday", service: toInputDate(celebration.date) },
        },
      ]
    : [];
  const known = profile.rites ?? [];
  const alone = loneRitesOf(known);
  const rites = alone.map(({ id, title }): MenuItem => ({
    id: "rite",
    title,
    detail: pages.order(profile.short),
    to: { tab: "menu", rite: id },
  }));
  const ceremonies: MenuItem = {
    id: "rites",
    title: pages.rites,
    detail: pages.ritesDetail,
    to: page("rites"),
  };
  const lectionary: MenuItem = {
    id: "lectionary",
    title: pages.wholeYear(profile.lectionary.title),
    to: page("lectionary"),
  };
  const prayers: MenuItem = {
    id: "prayers",
    title: pages.prayers,
    to: page("prayers"),
  };
  const update: MenuItem = {
    id: "update",
    title: pages.update,
    detail: words.updates.version(release?.version ?? APP_VERSION),
    news: release !== null,
    to: page("update"),
  };
  return [
    ...service,
    lectionary,
    prayers,
    ...rites,
    ...(alone.length < known.length ? [ceremonies] : []),
    {
      id: "plan",
      title: pages.plan,
      detail: planOutline(plan, words.plan),
      progress: plan ? plan.done / plan.steps.length : undefined,
      to: page("plan"),
    },
    {
      id: "history",
      title: pages.history,
      detail: history[0]?.label,
      to: page("history"),
    },
    { id: "favorites", title: pages.favorites, count: favorites.length, to: page("favorites") },
    {
      id: "collections",
      title: pages.collections,
      count: collections.length,
      to: page("collections"),
    },
    { id: "annotations", title: pages.marks, count: verses.length, to: page("annotations") },
    { id: "settings", title: pages.settings, detail: profile.short, to: page("settings") },
    ...(HAS_UPDATES ? [update] : []),
    {
      id: "about",
      title: pages.about,
      detail: pages.aboutDetail,
      to: page("about"),
    },
  ];
}
