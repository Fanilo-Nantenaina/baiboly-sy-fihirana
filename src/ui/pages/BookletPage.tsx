import { useState } from "react";
import { useChurch } from "../../application/church/store";
import { useSeries } from "../../application/church/useSeries";
import type { Location } from "../../application/navigation/model";
import { useNavigation } from "../../application/navigation/store";
import { useAnchors } from "../../application/useAnchors";
import { useAsync } from "../../application/useAsync";
import { useToday } from "../../application/useNow";
import { asksOccasion, saidSections } from "../../domain/liturgy";
import type { LiturgySlot, Occasion, ProposedHymn, Service } from "../../domain/types";
import { isSung, ordered, themesAt } from "../../domain/worship";
import { api } from "../../infrastructure/api";
import { ContentCard } from "../atoms/ContentCard";
import { ProposedHymns } from "../molecules/ProposedHymns";
import { SectionStrip } from "../molecules/SectionStrip";
import { HymnOffer } from "../organisms/HymnOffer";
import { OccasionPicker } from "../organisms/OccasionPicker";
import { OrderOfService } from "../organisms/OrderOfService";
import { PeekSheet } from "../organisms/PeekSheet";
import { ProposedHymnSheet } from "../organisms/ProposedHymnSheet";
import { ServicePicker } from "../organisms/ServicePicker";
import { Screen } from "../templates/Screen";
import { ReaderPage } from "./ReaderPage";

interface BookletPageProps {
  title: string;
  flourish?: string;
  location: Location;
  load: () => Promise<Service[]>;
  onBack?: () => void;
}

/** Une cérémonie telle que le livre la donne : liturgie du culte, enterrement. */
export function BookletPage({ title, flourish, location, load, onBack }: BookletPageProps) {
  const { go } = useNavigation();
  const { liturgy: voices } = useChurch().profile;
  const services = useAsync(load, []);
  const series = useSeries();
  const today = useToday();
  const themes = useAsync(() => api.hymnThemes(today, series), [today, series]);
  const [occasion, setOccasion] = useState<Occasion | null>(null);
  const [chosen, setChosen] = useState(0);
  const [peeked, setPeeked] = useState<string | null>(null);
  const [hymn, setHymn] = useState<ProposedHymn | null>(null);
  const { current, place, reach } = useAnchors();
  const { query } = location;
  const all = services.data ?? [];
  const service = all[chosen] ?? all[0];
  const sections = ordered(service?.sections ?? []);
  const said = saidSections(sections, occasion);
  const read = (query: string) => go({ ...location, query });
  const renderSlot = (slot: LiturgySlot) =>
    isSung(slot) && (
      <ContentCard label="Hira">
        {slot.hymns && (
          <div className="option-row">
            <ProposedHymns hymns={slot.hymns} onSelect={setHymn} />
          </div>
        )}
        <HymnOffer
          themes={themesAt(slot, themes.data ?? [])}
          onChoose={({ query }) => read(query)}
        />
      </ContentCard>
    );
  return (
    <>
      {query !== undefined && <ReaderPage location={{ ...location, query }} />}
      <Screen
        title={title}
        flourish={flourish}
        covered={query !== undefined}
        reading={said.length > 0}
        onBack={onBack}
        toolbar={
          <SectionStrip
            label={`Fizaran’ny ${title.toLowerCase()}`}
            sections={said}
            current={current}
            onSelect={reach}
          />
        }
        error={services.error}
        scrollKey={`${occasion ?? "choice"} ${chosen}`}
      >
        <ServicePicker label={title} services={all} value={chosen} onChange={setChosen} />
        {asksOccasion(sections) && (
          <OccasionPicker sections={sections} value={occasion} onChange={setOccasion} />
        )}
        {voices && said.length > 0 && (
          <OrderOfService
            key={`${chosen} ${occasion}`}
            title={service.title}
            sections={said}
            voices={voices}
            onPlace={place}
            onPeek={setPeeked}
            renderSlot={renderSlot}
          />
        )}
        <PeekSheet query={peeked} onOpen={read} onClose={() => setPeeked(null)} />
        <ProposedHymnSheet hymn={hymn} onOpen={read} onClose={() => setHymn(null)} />
      </Screen>
    </>
  );
}
