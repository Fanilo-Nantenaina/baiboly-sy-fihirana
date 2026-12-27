import { Fragment } from "react";
import { toInputDate } from "../../application/calendar";
import { useChurch } from "../../application/church/store";
import { useSeries } from "../../application/church/useSeries";
import { useNavigation } from "../../application/navigation/store";
import { useAsync } from "../../application/useAsync";
import { useKept } from "../../application/useKept";
import { useToday } from "../../application/useNow";
import { formatMonth } from "../../domain/dates";
import { byMonth, dayReferences, hymnsOf, yearLabel } from "../../domain/sunday";
import type { DayReadings } from "../../domain/types";
import { api } from "../../infrastructure/api";
import { Heading } from "../atoms/Heading";
import { ReferenceLine } from "../atoms/ReferenceLine";
import { FilterStrip } from "../molecules/FilterStrip";
import { ListRow } from "../molecules/ListRow";
import { Screen } from "../templates/Screen";

function Outline({ day, year }: { day: DayReadings; year: string }) {
  const hymns = hymnsOf(day.readings);
  return (
    <>
      {day.theme && !year.includes(day.theme) && (
        <span className="lectionary__theme">{day.theme}</span>
      )}
      <ReferenceLine references={dayReferences(day.readings)} />
      {hymns.length > 0 && <span className="lectionary__hymns">Hira {hymns.join(", ")}</span>}
    </>
  );
}

/** Le perikopa entier, d’un Avent à l’autre, année après année. */
export function LectionaryPage() {
  const { go, up } = useNavigation();
  const { profile, revision } = useChurch();
  const series = useSeries();
  const today = useToday();
  const [kept, keep] = useKept<string | null>(`lectionary.${profile.id}`, null);
  const years = useAsync(() => api.lectionaryYears(today, series), [today, series, revision]);
  const options = (years.data ?? []).map((year) => ({
    value: String(year.liturgical_year),
    content: yearLabel(year),
  }));
  const chosen = options.find(({ value }) => value === kept) ?? options[0];
  const shown = chosen?.value;
  const year = useAsync(
    () => (shown ? api.lectionaryYear(Number(shown), series) : Promise.resolve([])),
    [shown, series, revision],
  );
  return (
    <Screen
      title={`${profile.lectionary.title} manontolo`}
      onBack={up}
      error={years.error ?? year.error}
      scrollKey={`lectionary ${profile.id} ${shown}`}
      toolbar={
        shown && (
          <FilterStrip label="Taona litorjika" options={options} value={shown} onChange={keep} />
        )
      }
    >
      <div key={shown} className="lectionary">
        {byMonth(year.data ?? []).map((days) => (
          <Fragment key={formatMonth(days[0].celebration.date)}>
            <Heading level={3}>{formatMonth(days[0].celebration.date)}</Heading>
            <ul className="list">
              {days.map((day) => (
                <ListRow
                  key={day.celebration.date.day}
                  lead={<span className="month-list__day">{day.celebration.date.day}</span>}
                  title={day.celebration.name}
                  detail={<Outline day={day} year={chosen?.content ?? ""} />}
                  onSelect={() => go({ tab: "sunday", date: toInputDate(day.celebration.date) })}
                />
              ))}
            </ul>
          </Fragment>
        ))}
      </div>
    </Screen>
  );
}
