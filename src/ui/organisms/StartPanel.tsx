import { useLanguage, useWords } from "../../application/language/store";
import type { ReactElement } from "react";
import { APP_VERSION } from "../../application/platform";
import { useStart } from "../../application/start/useStart";
import { useUpdates } from "../../application/updates/store";
import { noteLines } from "../../domain/release";
import type { StartPage } from "../../domain/start";
import { Button } from "../atoms/Button";
import { Icon } from "../atoms/Icon";
import { Carousel } from "../molecules/Carousel";
import { NoteList } from "../molecules/NoteList";
import { Sheet } from "../molecules/Sheet";
import { UpdateAction } from "../molecules/UpdateAction";
import { ChurchChoice } from "./ChurchChoice";
import { VersionNews } from "./VersionNews";

const WAYS = [
  { id: "ask", icon: "search" },
  { id: "sunday", icon: "sunday" },
  { id: "all", icon: "all" },
] as const;

function Tour({ onDone }: { onDone: () => void }) {
  const { start, tabs, dock } = useWords();
  return (
    <>
      <ul className="ways">
        {WAYS.map(({ id, icon }) => (
          <li key={id}>
            <Icon name={icon} inked />
            <span>
              <strong>{id === "all" ? dock.all : tabs[id]}</strong>
              {start.ways[id]}
            </span>
          </li>
        ))}
      </ul>
      <Button className="button--wide" onClick={onDone}>
        {start.begin}
      </Button>
    </>
  );
}

function UpdateOffer({ onLater }: { onLater: () => void }) {
  const { start } = useWords();
  const language = useLanguage();
  const { release, activity } = useUpdates();
  if (!release) return null;
  return (
    <>
      <NoteList notes={noteLines(release.notes, language)} />
      <UpdateAction release={release} />
      {activity === "idle" && (
        <Button variant="ghost" className="start__later" onClick={onLater}>
          {start.later}
        </Button>
      )}
    </>
  );
}

/** Ce que l’app dit en s’ouvrant ; vide presque toujours, et rien ne s’affiche alors. */
export function StartPanel({ ready }: { ready: boolean }) {
  const { start, news } = useWords();
  const { pages, open, current, show, next, close, since } = useStart(ready);
  const { release } = useUpdates();
  const isNewcomer = pages.includes("tour");
  const titles: Record<StartPage, string> = {
    church: isNewcomer ? start.welcome : start.welcomeBack,
    tour: start.tour,
    news: start.news(APP_VERSION),
    update: start.update(release?.version ?? ""),
  };
  const contents: Record<StartPage, () => ReactElement> = {
    church: () => <ChurchChoice undecided={isNewcomer} onDone={next} />,
    tour: () => <Tour onDone={next} />,
    news: () => (
      <>
        <VersionNews versions={news} since={since} />
        <Button className="button--wide" onClick={next}>
          {start.goOn}
        </Button>
      </>
    ),
    update: () => <UpdateOffer onLater={next} />,
  };
  return (
    <Sheet title={titles[pages[current] ?? "church"]} open={open} onClose={close}>
      <Carousel
        label={start.label}
        pages={pages.map((id) => ({ id, content: contents[id]() }))}
        current={current}
        onChange={show}
      />
    </Sheet>
  );
}
