import { useWords } from "../../application/language/store";
import { useEffect, useState } from "react";
import { fromInputDate, plusDays, toInputDate } from "../../application/calendar";
import {
  isShownDay,
  shownFrom,
  stillShown,
  type ShownDay,
} from "../../application/church/shownDay";
import { useSunday } from "../../application/church/readings";
import { useChurch } from "../../application/church/store";
import { useSeries } from "../../application/church/useSeries";
import { hymnEntries } from "../../application/content/texts";
import { useNavigation, usePlace } from "../../application/navigation/store";
import { useSettings } from "../../application/settings/store";
import { placeOf } from "../../application/shelf/collections";
import { useShelf } from "../../application/shelf/store";
import { useKept } from "../../application/useKept";
import { useToday } from "../../application/useNow";
import { needsSeries } from "../../domain/sunday";
import type { CalendarDate } from "../../domain/types";
import { Button } from "../atoms/Button";
import { Icon } from "../atoms/Icon";
import { Message } from "../atoms/Message";
import { MonthSheet } from "../organisms/MonthSheet";
import { SeriesPicker } from "../organisms/SeriesPicker";
import { SundayCard } from "../organisms/SundayCard";
import { ReaderPage } from "./ReaderPage";
import { WorshipPage } from "./WorshipPage";
import { Screen } from "../templates/Screen";

export function SundayPage() {
  const { actions, dates, pages, sunday: words } = useWords();
  const { update } = useSettings();
  const series = useSeries();
  const { go, up, replace } = useNavigation();
  const { createCollection } = useShelf();
  const { profile } = useChurch();
  const location = usePlace();
  const day = useToday();
  const [kept, keep] = useKept<ShownDay | null>("sunday", null, isShownDay);
  const shown = stillShown(kept, day);
  const [picking, setPicking] = useState(false);
  const asked = location.date;
  useEffect(() => {
    const from = asked && fromInputDate(asked);
    if (from) keep(shownFrom(from, day));
  }, [asked]);
  /** Feuilleter quitte le jour que l’on était venu voir. */
  const show = (from: CalendarDate, direction?: ShownDay["direction"]) => {
    if (asked) replace({ tab: "sunday" });
    keep(shownFrom(from, day, direction));
  };
  const sunday = useSunday(shown);
  const { query, service } = location;
  if (service !== undefined) return <WorshipPage date={service} location={location} />;
  if (query !== undefined) return <ReaderPage location={{ ...location, query }} />;
  const date = sunday.data?.celebration.date;
  const shared = sunday.data && !needsSeries(sunday.data);
  const walk = (days: -1 | 1) =>
    date && show(plusDays(date, days), days > 0 ? "forward" : "backward");
  const collect = async (name: string, hymns: number[]) => {
    const collection = await createCollection(name, await hymnEntries(hymns));
    go(placeOf(collection));
  };
  const toolbar = (
    <div className="pager">
      <Button variant="ghost" aria-label={actions.previous} onClick={() => walk(-1)}>
        <Icon name="back" />
      </Button>
      {date && (
        <Button
          variant="chip"
          className="pager__date"
          aria-label={words.changeDate(dates.day(date))}
          onClick={() => setPicking(true)}
        >
          {dates.day(date)} <Icon name="down" />
        </Button>
      )}
      <Button variant="ghost" aria-label={actions.next} onClick={() => walk(1)}>
        <Icon name="forward" />
      </Button>
    </div>
  );
  return (
    <Screen
      title={profile.lectionary.title}
      flourish={words.flourish}
      onBack={asked ? up : undefined}
      scrollKey={date && toInputDate(date)}
      toolbar={toolbar}
      error={sunday.error}
    >
      {sunday.data && !shared && (
        <>
          {!series && <Message>{words.whichSeries}</Message>}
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
      <Button
        variant="chip"
        className="button--wide"
        onClick={() => go({ tab: "menu", page: "lectionary" })}
      >
        {pages.wholeYear(profile.lectionary.title)}
      </Button>
      {date && (
        <MonthSheet open={picking} date={date} onSelect={show} onClose={() => setPicking(false)} />
      )}
    </Screen>
  );
}
