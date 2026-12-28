import { useWords } from "../../application/language/store";
import { useState } from "react";
import type { NoticeId } from "../../application/about/notices";
import { isShown, noticeOf } from "../../application/about/shownNotices";
import { useNavigation, useTabLocation } from "../../application/navigation/store";
import { APP_VERSION } from "../../application/platform";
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

export function AboutPage() {
  const { pages, about, updates, notices, news } = useWords();
  const { notice } = useTabLocation("menu");
  const { go, up } = useNavigation();
  const [telling, setTelling] = useState(false);
  if (notice) return <NoticePage notice={noticeOf(notice, notices)} onBack={up} />;
  return (
    <Screen title={pages.about} onBack={up} scrollKey="about">
      <header className="about">
        <Scene />
        <Emblem />
        <h2 className="about__name">Baiboly sy Fihirana</h2>
        <p className="about__version">{updates.version(APP_VERSION)}</p>
        <p className="about__author">{about.author}</p>
      </header>
      <p className="about__words">{about.words}</p>
      <ul className="list">
        <ListRow
          lead={<Icon name="history" inked />}
          title={updates.news}
          detail={updates.version(news.map(({ version }) => version).join(", "))}
          onSelect={() => setTelling(true)}
        />
        {NOTICE_ICONS.filter(([id]) => isShown(id)).map(([id, icon]) => (
          <ListRow
            key={id}
            lead={<Icon name={icon} inked />}
            title={noticeOf(id, notices).title}
            detail={noticeOf(id, notices).summary}
            onSelect={() => go({ tab: "menu", page: "about", notice: id })}
          />
        ))}
      </ul>
      <Heading level={3}>{about.sources}</Heading>
      <dl className="sources">
        {about.sourceList.map(({ title, detail }) => (
          <div key={title}>
            <dt>{title}</dt>
            <dd>{detail}</dd>
          </div>
        ))}
      </dl>
      <p className="about__rights">{about.rights}</p>
      <JournalNotice />
      <Sheet title={updates.news} open={telling} onClose={() => setTelling(false)}>
        <VersionNews versions={news} />
      </Sheet>
    </Screen>
  );
}
