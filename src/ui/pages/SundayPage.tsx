import { useEffect, useState } from "react";
import { fromInputDate, plusDays, toInputDate } from "../../application/calendar";
import { useChurch } from "../../application/church/store";
import { useSeries } from "../../application/church/useSeries";
import { useNavigation, useTabLocation } from "../../application/navigation/store";
import { UNKNOWN_SERIES } from "../../application/settings/model";
import { useSettings } from "../../application/settings/store";
import { useShelf } from "../../application/shelf/store";
import { useAsync } from "../../application/useAsync";
import { useToday } from "../../application/useNow";
import { api } from "../../infrastructure/api";
import { formatDay } from "../../domain/dates";
import { needsSeries } from "../../domain/sunday";
import type { CalendarDate, Direction, Entry } from "../../domain/types";
import { Button } from "../atoms/Button";
import { Icon } from "../atoms/Icon";
import { Message } from "../atoms/Message";
import { SettingsButton } from "../molecules/SettingsButton";
import { MonthSheet } from "../organisms/MonthSheet";
import { SeriesPicker } from "../organisms/SeriesPicker";
import { SundayCard } from "../organisms/SundayCard";
import { ReaderPage } from "./ReaderPage";
import { WorshipPage } from "./WorshipPage";
import { Screen } from "../templates/Screen";

interface Anchor {
  from: CalendarDate;
  direction: Direction;
}

async function hymnEntries(numbers: number[]): Promise<Entry[]> {
  const replies = await Promise.all(numbers.map((number) => api.ask(String(number))));
  return replies.flatMap(({ entry }) => entry ?? []);
}

export function SundayPage() {
  const { update } = useSettings();
  const series = useSeries();
  const { go, up } = useNavigation();
  const { createCollection } = useShelf();
  const { profile, revision } = useChurch();
  const location = useTabLocation("sunday");
  const day = useToday();
  const [anchor, setAnchor] = useState<Anchor>({ from: day, direction: "forward" });
  const [picking, setPicking] = useState(false);
  useEffect(() => {
    const from = location.date ? fromInputDate(location.date) : day;
    if (from) setAnchor({ from, direction: "forward" });
  }, [location.date, day]);
  const setting = series ?? UNKNOWN_SERIES;
  const sunday = useAsync(
    () => api.sunday(anchor.from, anchor.direction, setting),
    [anchor, setting, revision],
  );
  const { query, service } = location;
  if (query !== undefined) return <ReaderPage location={{ ...location, query }} />;
  if (service !== undefined) return <WorshipPage date={service} />;
  const date = sunday.data?.celebration.date;
  const shared = sunday.data && !needsSeries(sunday.data);
  const walk = (days: -1 | 1) =>
    date && setAnchor({ from: plusDays(date, days), direction: days > 0 ? "forward" : "backward" });
  const collect = async (name: string, hymns: number[]) => {
    const collection = await createCollection(name, await hymnEntries(hymns));
    go({ tab: "ask", collection });
  };
  const toolbar = (
    <div className="pager">
      <Button variant="ghost" aria-label="Teo aloha" onClick={() => walk(-1)}>
        <Icon name="back" />
      </Button>
      {date && (
        <Button
          variant="chip"
          className="pager__date"
          aria-label={`Ovay ny daty : ${formatDay(date)}`}
          onClick={() => setPicking(true)}
        >
          {formatDay(date)} <Icon name="down" />
        </Button>
      )}
      <Button variant="ghost" aria-label="Manaraka" onClick={() => walk(1)}>
        <Icon name="forward" />
      </Button>
    </div>
  );
  return (
    <Screen
      title={profile.lectionary.title}
      onBack={location.date ? up : undefined}
      actions={<SettingsButton />}
      toolbar={toolbar}
      error={sunday.error}
    >
      {sunday.data && !shared && (
        <>
          {!series && (
            <Message>
              Andiany fahafiry no ampiasain’ny fiangonanao amin’ity taona litorjika ity ?
            </Message>
          )}
          <SeriesPicker
            liturgicalYear={sunday.data.celebration.liturgical_year}
            groups={sunday.data.groups}
            value={series && sunday.data.series}
            onChange={(chosen) => update({ series: chosen })}
          />
        </>
      )}
      {sunday.data && (shared || series) && (
        <div
          key={`${sunday.data.celebration.name} ${sunday.data.series}`}
          className="reader__page"
          data-from="fade"
        >
          <SundayCard
            sunday={sunday.data}
            onOpen={(query, sequence) => go({ ...location, query, sequence })}
            onCollect={collect}
            onAttend={() => date && go({ tab: "sunday", service: toInputDate(date) })}
          />
        </div>
      )}
      {date && (
        <MonthSheet
          open={picking}
          date={date}
          onSelect={(from) => setAnchor({ from, direction: "forward" })}
          onClose={() => setPicking(false)}
        />
      )}
    </Screen>
  );
}
