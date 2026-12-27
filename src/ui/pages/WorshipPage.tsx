import { useState } from "react";
import { fromInputDate } from "../../application/calendar";
import { useChurch } from "../../application/church/store";
import { useSeries } from "../../application/church/useSeries";
import type { Location } from "../../application/navigation/model";
import { useNavigation } from "../../application/navigation/store";
import { UNKNOWN_SERIES } from "../../application/settings/model";
import { useAnchors } from "../../application/useAnchors";
import { useAsync } from "../../application/useAsync";
import { useSelection } from "../../application/useSelection";
import { worshipKey } from "../../application/worship/model";
import { usePreparation } from "../../application/worship/usePreparation";
import { formatDay } from "../../domain/dates";
import { asksOccasion, saidSections } from "../../domain/liturgy";
import { knownReadings, readingChoices } from "../../domain/sunday";
import type { LiturgySlot } from "../../domain/types";
import {
  dayHymns,
  fill,
  hymnSlots,
  isSung,
  ordered,
  plainOrder,
  readingsOf,
} from "../../domain/worship";
import { api } from "../../infrastructure/api";
import { Message } from "../atoms/Message";
import { SectionStrip } from "../molecules/SectionStrip";
import { HymnSheet } from "../organisms/HymnSheet";
import { HymnSlot } from "../organisms/HymnSlot";
import { OccasionPicker } from "../organisms/OccasionPicker";
import { OrderOfService } from "../organisms/OrderOfService";
import { PeekSheet } from "../organisms/PeekSheet";
import { ReadingText } from "../organisms/ReadingText";
import { SelectionBar } from "../organisms/SelectionBar";
import { ServicePicker } from "../organisms/ServicePicker";
import { Screen } from "../templates/Screen";
import { ReaderPage } from "./ReaderPage";

interface WorshipPageProps {
  date: string;
  location: Location;
}

/** Le culte d’un jour sur une seule page : liturgie, chants et lectures à leur place. */
export function WorshipPage({ date, location }: WorshipPageProps) {
  const { query } = location;
  const { go, up } = useNavigation();
  const { profile, revision } = useChurch();
  const series = useSeries();
  const setting = series ?? UNKNOWN_SERIES;
  const { preparation, prepare } = usePreparation(worshipKey(date, profile.id));
  const { service: chosen, occasion, hymns, texts = {} } = preparation;
  const selection = useSelection(date);
  const { current, place, reach } = useAnchors();
  const [typing, setTyping] = useState<string | null>(null);
  const [peeked, setPeeked] = useState<string | null>(null);
  const day = useAsync(
    () => api.sunday(fromInputDate(date)!, "forward", setting),
    [date, setting, revision],
  );
  const services = useAsync(api.liturgy, []);
  const all = services.data ?? [];
  const sunday = day.data;
  const readings = sunday ? knownReadings(sunday, series !== null) : [];
  const liturgy = all[chosen] ?? all[0];
  const sections = liturgy ? ordered(liturgy.sections) : plainOrder(readings, hymns);
  const said = saidSections(sections, occasion);
  const slots = hymnSlots(said);
  const placed = Object.values(hymns);
  const suggestions = sunday ? dayHymns(sunday).filter(({ query }) => !placed.includes(query)) : [];

  const put = (slot: string, queries: string[]) =>
    prepare({ hymns: fill(slots, hymns, slot, queries) });
  const clear = (slot: string) => {
    const { [slot]: _, ...others } = hymns;
    prepare({ hymns: others });
  };
  const read = (query: string, focus?: number) =>
    go({ tab: "sunday", service: date, query, focus });

  const renderSlot = (slot: LiturgySlot, id: string) =>
    isSung(slot) ? (
      <HymnSlot
        query={hymns[id]}
        proposed={slot.hymns}
        suggestions={suggestions}
        onChoose={(query) => put(id, [query])}
        onType={() => setTyping(id)}
        onClear={() => clear(id)}
      />
    ) : (
      readingChoices(readingsOf(slot, readings)).map((choices) => (
        <ReadingText
          key={`${choices[0].kind} ${choices[0].reference}`}
          choices={choices}
          chosen={texts[choices[0].kind]}
          onChoose={(reference) => prepare({ texts: { ...texts, [choices[0].kind]: reference } })}
          selection={selection}
          onPeek={setPeeked}
          onWhole={read}
        />
      ))
    );

  return (
    <>
      {query !== undefined && <ReaderPage location={{ ...location, query }} />}
      <Screen
        covered={query !== undefined}
        reading
        title="Fotoam-pivavahana"
        onBack={up}
        toolbar={
          <SectionStrip
            label="Fizaran’ny fotoana"
            sections={said}
            current={current}
            onSelect={reach}
          />
        }
        footer={<SelectionBar selection={selection} />}
        error={day.error ?? services.error}
        scrollKey={`${date} ${occasion ?? "choice"} ${chosen}`}
      >
        <ServicePicker
          services={all}
          value={chosen}
          onChange={(service) => prepare({ service, hymns: {} })}
        />
        {asksOccasion(sections) && (
          <OccasionPicker
            sections={sections}
            value={occasion}
            onChange={(value) => prepare({ occasion: value })}
          />
        )}
        {services.data && !liturgy && (
          <Message>
            Mbola tsy ao amin’ny app ny litorjia {profile.short} : ny hira sy ny vakiteny no hita
            eto.
          </Message>
        )}
        {sunday && services.data && said.length > 0 && (
          <OrderOfService
            key={`${chosen} ${occasion}`}
            title={sunday.celebration.name}
            subtitle={formatDay(sunday.celebration.date)}
            sections={said}
            voices={profile.liturgy}
            onPlace={place}
            onPeek={setPeeked}
            renderSlot={renderSlot}
          />
        )}
        <HymnSheet
          open={typing !== null}
          onChoose={(entries) =>
            typing &&
            put(
              typing,
              entries.map(({ query }) => query),
            )
          }
          onClose={() => setTyping(null)}
        />
        <PeekSheet query={peeked} onOpen={read} onClose={() => setPeeked(null)} />
      </Screen>
    </>
  );
}
