import { useAnnotations } from "../../application/annotations/store";
import { toInputDate } from "../../application/calendar";
import { useChurch } from "../../application/church/store";
import { useNextSunday } from "../../application/church/useNextSunday";
import type { Location } from "../../application/navigation/model";
import { useNavigation } from "../../application/navigation/store";
import { outline } from "../../application/plan/model";
import { usePlan } from "../../application/plan/store";
import { useShelf } from "../../application/shelf/store";
import { useUpdates } from "../../application/updates/store";
import { formatDay } from "../../domain/dates";
import { APP_VERSION, HAS_UPDATES } from "../../infrastructure/updates";
import { Heading } from "../atoms/Heading";
import { Icon, type IconName } from "../atoms/Icon";
import { ListRow } from "../molecules/ListRow";

interface MenuItem {
  icon: IconName;
  title: string;
  detail?: string;
  to: Location;
}

const labels = (named: { label: string }[]) => named.map(({ label }) => label).join(" · ");

/** Tout ce qui n’a pas son onglet, dans l’ordre où l’on s’en sert ; les réglages ferment la marche. */
export function MenuList() {
  const { go } = useNavigation();
  const { profile } = useChurch();
  const { plan } = usePlan();
  const { favorites, history, collections } = useShelf();
  const { verses } = useAnnotations();
  const { release } = useUpdates();
  const celebration = useNextSunday()?.celebration;
  const worship: MenuItem[] = celebration
    ? [
        {
          icon: "cross",
          title: "Araho ny fotoam-pivavahana",
          detail: `${celebration.name} · ${formatDay(celebration.date)}`,
          to: { tab: "sunday", service: toInputDate(celebration.date) },
        },
      ]
    : [];
  const rites = (profile.rites ?? []).map(({ id, title }): MenuItem => ({
    icon: "candle",
    title,
    detail: `Fandaharana ${profile.short}`,
    to: { tab: "menu", rite: id },
  }));
  const update: MenuItem = {
    icon: "update",
    title: "Fanavaozana",
    detail: release
      ? `Misy kinova vaovao�: ${release.version}`
      : `Kinova ${APP_VERSION} no ampiasaina`,
    to: { tab: "menu", page: "update" },
  };
  const groups: { title: string; items: MenuItem[] }[] = [
    { title: "Fiangonana", items: [...worship, ...rites] },
    {
      title: "Famakiana",
      items: [
        {
          icon: "calendar",
          title: "Drafitra famakiana",
          detail: outline(plan),
          to: { tab: "menu", page: "plan" },
        },
        {
          icon: "history",
          title: "Vao novakina",
          detail: labels(history.slice(0, 3)),
          to: { tab: "menu", page: "history" },
        },
      ],
    },
    {
      title: "Voatahiry",
      items: [
        {
          icon: "heart",
          title: "Ankafiziko",
          detail: labels(favorites.slice(0, 3)),
          to: { tab: "menu", page: "favorites" },
        },
        {
          icon: "list",
          title: "Lisitra",
          detail: collections.map(({ name }) => name).join(" · "),
          to: { tab: "menu", page: "collections" },
        },
        {
          icon: "marker",
          title: "Marika sy naoty",
          detail: verses.length > 0 ? `${verses.length} andininy voamarika` : "",
          to: { tab: "menu", page: "annotations" },
        },
      ],
    },
    {
      title: "Ny app",
      items: [
        ...(HAS_UPDATES ? [update] : []),
        {
          icon: "settings",
          title: "Fikirana",
          detail: `${profile.short} · loko · soratra · fampahatsiahivana`,
          to: { tab: "menu", page: "settings" },
        },
      ],
    },
  ];
  return groups
    .filter(({ items }) => items.length > 0)
    .map(({ title, items }) => (
      <section key={title} className="home-section">
        <Heading level={3}>{title}</Heading>
        <ul className="list">
          {items.map(({ icon, title, detail, to }) => (
            <ListRow
              key={title}
              lead={<Icon name={icon} />}
              title={title}
              detail={detail}
              onSelect={() => go(to)}
            />
          ))}
        </ul>
      </section>
    ));
}
