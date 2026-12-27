import { useState } from "react";
import type { NoticeId } from "../../application/about/notices";
import { isShown, noticeOf } from "../../application/about/shownNotices";
import { useUsage } from "../../application/about/useUsage";
import { DEVICE_NAME } from "../../application/deviceName";
import { useNavigation, useTabLocation } from "../../application/navigation/store";
import { APP_VERSION } from "../../application/platform";
import { VERSIONS } from "../../application/updates/notes";
import { Emblem } from "../art/Emblem";
import { Scene } from "../art/Scene";
import { Heading } from "../atoms/Heading";
import { Icon, type IconName } from "../atoms/Icon";
import { ListRow } from "../molecules/ListRow";
import { Sheet } from "../molecules/Sheet";
import { JournalNotice } from "../organisms/JournalNotice";
import { VersionNews } from "../organisms/VersionNews";
import { Screen } from "../templates/Screen";
import { NoticePage } from "./NoticePage";

const NOTICE_ICONS: [NoticeId, IconName][] = [
  ["permissions", "key"],
  ["privacy", "shield"],
  ["disclaimer", "caution"],
  ["terms", "terms"],
];

const SOURCES: { title: string; detail: string }[] = [
  { title: "Baiboly Malagasy 1865", detail: "MG-Bible-65, nampitahaina tamin’ny fanontana 1889" },
  { title: "Fihirana FFPM, Fanampiny ary Antema", detail: "Fihirana-FFPM, fihirana.org" },
  { title: "Hira sy lamesa katolika", detail: "katolika.org" },
  { title: "Perikopa", detail: "Perikopa FLM, fjkm.mg, fjkmbrest.fr, katolika.org" },
  { title: "Litorjia sy vavaka", detail: "Ny bokin’ny fiangonana avy" },
];

export function AboutPage() {
  const { notice } = useTabLocation("menu");
  const { go, up } = useNavigation();
  const usage = useUsage();
  const [telling, setTelling] = useState(false);
  if (notice) return <NoticePage notice={noticeOf(notice)} onBack={up} />;
  return (
    <Screen title="Momba ny app" onBack={up} scrollKey="about">
      <header className="about">
        <Scene />
        <Emblem />
        <h2 className="about__name">Baiboly sy Fihirana</h2>
        <p className="about__version">Kinova {APP_VERSION}</p>
        <p className="about__author">Nataon’i Fanilo Nantenaina</p>
      </header>
      <p className="about__words">
        Ny Baiboly, ny fihirana, ny litorjia ary ny vavaka ao anaty {DEVICE_NAME} iray : vakiana na
        aiza na aiza, na tsy misy aterineto aza.
      </p>
      {usage && <p className="about__usage">{usage}</p>}
      <ul className="list">
        <ListRow
          lead={<Icon name="history" inked />}
          title="Inona no vaovao"
          detail={`Kinova ${VERSIONS.map(({ version }) => version).join(", ")}`}
          onSelect={() => setTelling(true)}
        />
        {NOTICE_ICONS.filter(([id]) => isShown(id)).map(([id, icon]) => (
          <ListRow
            key={id}
            lead={<Icon name={icon} inked />}
            title={noticeOf(id).title}
            detail={noticeOf(id).summary}
            onSelect={() => go({ tab: "menu", page: "about", notice: id })}
          />
        ))}
      </ul>
      <Heading level={3}>Loharano</Heading>
      <dl className="sources">
        {SOURCES.map(({ title, detail }) => (
          <div key={title}>
            <dt>{title}</dt>
            <dd>{detail}</dd>
          </div>
        ))}
      </dl>
      <JournalNotice />
      <Sheet title="Inona no vaovao" open={telling} onClose={() => setTelling(false)}>
        <VersionNews versions={VERSIONS} />
      </Sheet>
    </Screen>
  );
}
