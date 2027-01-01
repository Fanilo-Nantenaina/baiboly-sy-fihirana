import { useWords } from "../../application/language/store";
import { useState } from "react";
import { useHymnThemes } from "../../application/church/readings";
import { useChurch } from "../../application/church/store";
import type { Location } from "../../application/navigation/model";
import { useNavigation } from "../../application/navigation/store";
import { useAnchors } from "../../application/useAnchors";
import { useAsync } from "../../application/useAsync";
import { useToday } from "../../application/useNow";
import { useKept } from "../../application/useKept";
import { useHymnPlaces } from "../../application/worship/useHymnPlaces";
import { asksOccasion, saidSections } from "../../domain/liturgy";
import type { LiturgySlot, Occasion, ProposedHymn, Service } from "../../domain/types";
import { hymnSlots, isSung, ordered, themesAt, type HymnChoices } from "../../domain/worship";
import { SectionStrip } from "../molecules/SectionStrip";
import { HymnChoice } from "../organisms/HymnChoice";
import { HymnPlace } from "../organisms/HymnPlace";
import { HymnSheet } from "../organisms/HymnSheet";
import { OccasionPicker } from "../organisms/OccasionPicker";
import { OrderOfService } from "../organisms/OrderOfService";
import { PeekSheet } from "../organisms/PeekSheet";
import { PlaceSheet } from "../organisms/PlaceSheet";
import { ProposedHymnSheet } from "../organisms/ProposedHymnSheet";
import { ServicePicker } from "../organisms/ServicePicker";
import { Screen } from "../templates/Screen";
import { ReaderPage } from "./ReaderPage";

interface BookletPageProps {
  title: string;
  flourish?: string;
  location: Location;
  load: () => Promise<Service[]>;
  /** Nom sous lequel les chants choisis restent à leur place ; sans lui, on ne fait que les lire. */
  prepared?: string;
  onBack?: () => void;
}

/** Une cérémonie telle que le livre la donne : liturgie du culte, enterrement. */
export function BookletPage(props: BookletPageProps) {
  const { title, flourish, location, load, prepared, onBack } = props;
  const { service: words } = useWords();
  const { go } = useNavigation();
  const { liturgy: voices } = useChurch().profile;
  const services = useAsync(load, []);
  const themes = useHymnThemes(useToday());
  const [occasion, setOccasion] = useState<Occasion | null>(null);
  const [chosen, setChosen] = useState(0);
  const [peeked, setPeeked] = useState<string | null>(null);
  const [hymn, setHymn] = useState<ProposedHymn | null>(null);
  const [typing, setTyping] = useState(false);
  const { current, place, reach } = useAnchors();
  const { query } = location;
  const all = services.data ?? [];
  const service = all[chosen] ?? all[0];
  const sections = ordered(service?.sections ?? []);
  const said = saidSections(sections, occasion);
  const [hymns, keep] = useKept<HymnChoices>(`hymns.${prepared ?? ""}`, {});
  const idOf = (slot: string) => `${chosen}.${slot}`;
  const places = useHymnPlaces(hymnSlots(said).map(idOf), hymns, keep);
  const read = (query: string) => go({ ...location, query });
  const renderSlot = (slot: LiturgySlot, id: string) => {
    if (!isSung(slot)) return null;
    if (prepared) return <HymnPlace places={places} id={idOf(id)} slot={slot} themes={themes} />;
    return (
      <HymnChoice
        proposed={slot.hymns}
        themes={themesAt(slot, themes)}
        onPropose={setHymn}
        onChoose={({ query }) => read(query)}
        onType={() => setTyping(true)}
      />
    );
  };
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
            label={words.partsOf(title)}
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
        <HymnSheet open={typing} onChoose={read} onClose={() => setTyping(false)} />
        <PlaceSheet places={places} />
        <PeekSheet query={peeked} onOpen={read} onClose={() => setPeeked(null)} />
        <ProposedHymnSheet hymn={hymn} onOpen={read} onClose={() => setHymn(null)} />
      </Screen>
    </>
  );
}
