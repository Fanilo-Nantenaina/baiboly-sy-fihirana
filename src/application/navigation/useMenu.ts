import { useAnnotations } from "../annotations/store";
import { toInputDate } from "../calendar";
import { useChurch } from "../church/store";
import { useNextSunday } from "../church/useNextSunday";
import { outline } from "../plan/model";
import { usePlan } from "../plan/store";
import { useShelf } from "../shelf/store";
import { useUpdates } from "../updates/store";
import { formatDay } from "../../domain/dates";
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
          title: "Hanaraka ny fotoam-pivavahana",
          detail: `${celebration.name} · ${formatDay(celebration.date)}`,
          to: { tab: "sunday", service: toInputDate(celebration.date) },
        },
      ]
    : [];
  const rites = (profile.rites ?? []).map(({ id, title }): MenuItem => ({
    id: "rite",
    title,
    detail: `Fandaharana ${profile.short}`,
    to: { tab: "menu", rite: id },
  }));
  const lectionary: MenuItem = {
    id: "lectionary",
    title: `${profile.lectionary.title} manontolo`,
    to: page("lectionary"),
  };
  const prayers: MenuItem = {
    id: "prayers",
    title: "Vavaka sy fanekem-pinoana",
    to: page("prayers"),
  };
  const update: MenuItem = {
    id: "update",
    title: "Fanavaozana",
    detail: release ? `Kinova ${release.version}` : `Kinova ${APP_VERSION}`,
    news: release !== null,
    to: page("update"),
  };
  return [
    ...service,
    lectionary,
    prayers,
    ...rites,
    {
      id: "plan",
      title: "Drafitra famakiana",
      detail: outline(plan),
      progress: plan ? plan.done / plan.steps.length : undefined,
      to: page("plan"),
    },
    {
      id: "history",
      title: "Vao novakina",
      detail: history[0]?.label,
      to: page("history"),
    },
    { id: "favorites", title: "Ankafiziko", count: favorites.length, to: page("favorites") },
    { id: "collections", title: "Lisitra", count: collections.length, to: page("collections") },
    { id: "annotations", title: "Marika", count: verses.length, to: page("annotations") },
    { id: "settings", title: "Fikirana", detail: profile.short, to: page("settings") },
    ...(HAS_UPDATES ? [update] : []),
    {
      id: "about",
      title: "Momba ny app",
      detail: "Loharano, alalana, tsiambaratelo ary fepetra",
      to: page("about"),
    },
  ];
}
