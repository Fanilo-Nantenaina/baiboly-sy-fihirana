import { yearName } from "../../application/language/lectionary";
import { useWords } from "../../application/language/store";
import { Fragment } from "react";
import { toInputDate } from "../../application/calendar";
import { useLectionaryYear, useLectionaryYears } from "../../application/church/readings";
import { useChurch } from "../../application/church/store";
import { useNavigation } from "../../application/navigation/store";
import { useKept } from "../../application/useKept";
import { byMonth, dayReferences, hymnsOf } from "../../domain/sunday";
import type { DayReadings } from "../../domain/types";
import { Heading } from "../atoms/Heading";
import { ReferenceLine } from "../atoms/ReferenceLine";
import { FilterStrip } from "../molecules/FilterStrip";
import { ListRow } from "../molecules/ListRow";
import { Screen } from "../templates/Screen";

function Outline({ day }: { day: DayReadings }) {
  const { sunday } = useWords();
  const hymns = hymnsOf(day.readings);
  return (
    <>
      {day.theme && <span className="lectionary__theme">{day.theme}</span>}
      <ReferenceLine references={dayReferences(day.readings)} />
      {hymns.length > 0 && (
        <span className="lectionary__hymns">{sunday.hymns(hymns.join(", "))}</span>
      )}
    </>
  );
}

/** Le perikopa entier, d’un Avent à l’autre, année après année. */
export function LectionaryPage() {
  const { pages, sunday, dates } = useWords();
  const { go, up } = useNavigation();
  const { profile } = useChurch();
  const [kept, keep] = useKept<string | null>(`lectionary.${profile.id}`, null);
  const years = useLectionaryYears();
  const options = (years.data ?? []).map((year) => ({
    value: String(year.liturgical_year),
    content: yearName(year, sunday),
  }));
  const chosen = options.find(({ value }) => value === kept) ?? options[0];
  const shown = chosen?.value;
  const year = useLectionaryYear(shown);
  return (
    <Screen
      title={pages.wholeYear(profile.lectionary.title)}
      onBack={up}
      error={years.error ?? year.error}
      scrollKey={`lectionary ${profile.id} ${shown}`}
      toolbar={
        shown && (
          <FilterStrip
            label={sunday.liturgicalYear}
            options={options}
            value={shown}
            onChange={keep}
          />
        )
      }
    >
      <div key={shown} className="lectionary">
        {byMonth(year.data ?? []).map((days) => (
          <Fragment key={dates.month(days[0].celebration.date)}>
            <Heading level={3}>{dates.month(days[0].celebration.date)}</Heading>
            <ul className="list">
              {days.map((day) => (
                <ListRow
                  key={day.celebration.date.day}
                  lead={<span className="month-list__day">{day.celebration.date.day}</span>}
                  title={day.celebration.name}
                  detail={<Outline day={day} />}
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
