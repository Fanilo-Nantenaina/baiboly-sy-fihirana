import { useState } from "react";
import { useChurch } from "../../application/church/store";
import { useAnchors } from "../../application/useAnchors";
import { useAsync } from "../../application/useAsync";
import { asksOccasion, saidSections } from "../../domain/liturgy";
import type { Occasion } from "../../domain/types";
import { ordered } from "../../domain/worship";
import { api } from "../../infrastructure/api";
import { SectionStrip } from "../molecules/SectionStrip";
import { SettingsButton } from "../molecules/SettingsButton";
import { OccasionPicker } from "../organisms/OccasionPicker";
import { OrderOfService } from "../organisms/OrderOfService";
import { ServicePicker } from "../organisms/ServicePicker";
import { Screen } from "../templates/Screen";

export function LiturgyPage() {
  const services = useAsync(api.liturgy, []);
  const [occasion, setOccasion] = useState<Occasion | null>(null);
  const [chosen, setChosen] = useState(0);
  const { liturgy } = useChurch().profile;
  const { current, place, reach } = useAnchors();
  const all = services.data ?? [];
  const service = all[chosen] ?? all[0];
  const sections = ordered(service?.sections ?? []);
  const said = saidSections(sections, occasion);
  return (
    <Screen
      title="Litorjia"
      actions={<SettingsButton />}
      toolbar={
        <SectionStrip
          label="Fizaran’ny litorjia"
          sections={said}
          current={current}
          onSelect={reach}
        />
      }
      error={services.error}
      scrollKey={`${occasion ?? "choice"} ${chosen}`}
    >
      <ServicePicker services={all} value={chosen} onChange={setChosen} />
      {asksOccasion(sections) && (
        <OccasionPicker sections={sections} value={occasion} onChange={setOccasion} />
      )}
      {liturgy && said.length > 0 && (
        <OrderOfService
          key={`${chosen} ${occasion}`}
          title={service.title}
          sections={said}
          voices={liturgy}
          onPlace={place}
        />
      )}
    </Screen>
  );
}
