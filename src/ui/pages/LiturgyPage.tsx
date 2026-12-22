import { useRef, useState } from "react";
import { useChurch } from "../../application/church/store";
import { useAsync } from "../../application/useAsync";
import { isSaid } from "../../domain/liturgy";
import type { Occasion } from "../../domain/types";
import { api } from "../../infrastructure/api";
import { Button } from "../atoms/Button";
import { LiturgyStepBlock } from "../molecules/LiturgyStepBlock";
import { SegmentedControl } from "../molecules/SegmentedControl";
import { SettingsButton } from "../molecules/SettingsButton";
import { TitleBadge } from "../molecules/TitleBadge";
import { OccasionPicker } from "../organisms/OccasionPicker";
import { Screen } from "../templates/Screen";

/** « LAMESA — Vavaka fisaorana II » → « Vavaka fisaorana II » */
const shortTitle = (title: string) => title.split(" — ").at(-1) ?? title;

export function LiturgyPage() {
  const services = useAsync(api.liturgy, []);
  const [occasion, setOccasion] = useState<Occasion | null>(null);
  const [chosen, setChosen] = useState(0);
  const { liturgy } = useChurch().profile;
  const elements = useRef(new Map<number, HTMLElement>());
  const all = services.data ?? [];
  const service = all[chosen] ?? all[0];
  const sections = (service?.sections ?? []).map((section, id) => ({ ...section, id }));
  const asked = sections.some((section) => section.occasion);
  const said = asked && !occasion ? [] : sections.filter((section) => isSaid(section, occasion));
  const titled = said.filter(({ title }) => title);
  const toolbar = titled.length > 0 && (
    <nav className="section-strip" aria-label="Fizaran’ny litorjia">
      {titled.map(({ id, title }) => (
        <Button
          key={id}
          variant="chip"
          onClick={() => elements.current.get(id)?.scrollIntoView({ block: "start" })}
        >
          {title}
        </Button>
      ))}
    </nav>
  );
  return (
    <Screen
      title="Litorjia"
      actions={<SettingsButton />}
      toolbar={toolbar}
      error={services.error}
      scrollKey={`${occasion ?? "choice"} ${chosen}`}
    >
      {all.length > 1 && (
        <SegmentedControl
          label="Litorjia"
          segments={all.map(({ title }, value) => ({ value, label: shortTitle(title) }))}
          value={chosen}
          onChange={setChosen}
        />
      )}
      {asked && <OccasionPicker sections={sections} value={occasion} onChange={setOccasion} />}
      {liturgy && said.length > 0 && (
        <article key={`${chosen} ${occasion}`} className="liturgy reader__page" data-from="fade">
          <TitleBadge name={service.title} />
          {said.map(({ id, title, steps }) => (
            <section
              key={id}
              className="liturgy__section"
              ref={(element) => {
                if (element) elements.current.set(id, element);
              }}
            >
              {title && <h3 className="reading-title">{title}</h3>}
              {steps.map((step, index) => (
                <LiturgyStepBlock key={index} step={step} voices={liturgy} />
              ))}
            </section>
          ))}
        </article>
      )}
    </Screen>
  );
}
