import type { ReactElement } from "react";
import { APP_VERSION } from "../../application/platform";
import { useStart } from "../../application/start/useStart";
import { VERSIONS } from "../../application/updates/notes";
import { useUpdates } from "../../application/updates/store";
import { noteLines } from "../../domain/release";
import type { StartPage } from "../../domain/start";
import { Button } from "../atoms/Button";
import { Icon, type IconName } from "../atoms/Icon";
import { Carousel } from "../molecules/Carousel";
import { NoteList } from "../molecules/NoteList";
import { Sheet } from "../molecules/Sheet";
import { UpdateAction } from "../molecules/UpdateAction";
import { ChurchChoice } from "./ChurchChoice";
import { VersionNews } from "./VersionNews";

const WAYS: { icon: IconName; title: string; text: string }[] = [
  {
    icon: "search",
    title: "Hitady",
    text: "Laharan-kira (452), andinin-teny (Jao 3:16) na teny (fitiavana), ao anaty bara iray.",
  },
  {
    icon: "sunday",
    title: "Alahady",
    text: "Ny vakiteny, ny hira ary ny filaharan’ny fotoam-pivavahana amin’ny andro iray.",
  },
  {
    icon: "all",
    title: "Rehetra",
    text: "Vavaka, drafitra famakiana, ankafiziko, lisitra ary fikirana.",
  },
];

function Tour({ onDone }: { onDone: () => void }) {
  return (
    <>
      <ul className="ways">
        {WAYS.map(({ icon, title, text }) => (
          <li key={title}>
            <Icon name={icon} inked />
            <span>
              <strong>{title}</strong>
              {text}
            </span>
          </li>
        ))}
      </ul>
      <Button className="button--wide" onClick={onDone}>
        Hanomboka
      </Button>
    </>
  );
}

function UpdateOffer({ onLater }: { onLater: () => void }) {
  const { release, activity } = useUpdates();
  if (!release) return null;
  return (
    <>
      <NoteList notes={noteLines(release.notes)} />
      <UpdateAction release={release} />
      {activity === "idle" && (
        <Button variant="ghost" className="start__later" onClick={onLater}>
          Rehefa avy eo
        </Button>
      )}
    </>
  );
}

/** Ce que l’app dit en s’ouvrant ; vide presque toujours, et rien ne s’affiche alors. */
export function StartPanel({ ready }: { ready: boolean }) {
  const { pages, open, current, show, next, close, since } = useStart(ready);
  const { release } = useUpdates();
  const isNewcomer = pages.includes("tour");
  const titles: Record<StartPage, string> = {
    church: isNewcomer ? "Tonga soa" : "Tonga soa indray",
    tour: "Izay azo atao",
    news: `Vaovao ao amin’ny ${APP_VERSION}`,
    update: `Misy kinova vaovao : ${release?.version ?? ""}`,
  };
  const contents: Record<StartPage, () => ReactElement> = {
    church: () => <ChurchChoice undecided={isNewcomer} onDone={next} />,
    tour: () => <Tour onDone={next} />,
    news: () => (
      <>
        <VersionNews versions={VERSIONS} since={since} />
        <Button className="button--wide" onClick={next}>
          Hanohy
        </Button>
      </>
    ),
    update: () => <UpdateOffer onLater={next} />,
  };
  return (
    <Sheet title={titles[pages[current] ?? "church"]} open={open} onClose={close}>
      <Carousel
        label="Fisokafana"
        pages={pages.map((id) => ({ id, content: contents[id]() }))}
        current={current}
        onChange={show}
      />
    </Sheet>
  );
}
