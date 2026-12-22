import { useRef, useState } from "react";
import { useAsync } from "../../application/useAsync";
import { isSaid } from "../../domain/liturgy";
import type { Occasion } from "../../domain/types";
import { api } from "../../infrastructure/api";
import { Button } from "../atoms/Button";
import { LiturgyStepBlock } from "../molecules/LiturgyStepBlock";
import { SettingsButton } from "../molecules/SettingsButton";
import { TitleBadge } from "../molecules/TitleBadge";
import { OccasionPicker } from "../organisms/OccasionPicker";
import { Screen } from "../templates/Screen";

export function LiturgyPage() {
  const services = useAsync(api.liturgy, []);
  const [occasion, setOccasion] = useState<Occasion | null>(null);
  const elements = useRef(new Map<string, HTMLElement>());
  const all = services.data ?? [];
  const said = all.map(({ title, sections }, s) => ({
    title,
    sections: occasion
      ? sections
          .map((section, i) => ({ ...section, id: `${s}-${i}` }))
          .filter((section) => isSaid(section, occasion))
      : [],
  }));
  const titled = said.flatMap(({ sections }) => sections.filter(({ title }) => title));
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
      scrollKey={occasion ?? "choice"}
    >
      {services.data && (
        <OccasionPicker
          sections={all.flatMap(({ sections }) => sections)}
          value={occasion}
          onChange={setOccasion}
        />
      )}
      {occasion &&
        said.map((service) => (
          <article
            key={`${service.title} ${occasion}`}
            className="liturgy reader__page"
            data-from="fade"
          >
            <TitleBadge name={service.title} />
            {service.sections.map(({ id, title, steps }) => (
              <section
                key={id}
                className="liturgy__section"
                ref={(element) => {
                  if (element) elements.current.set(id, element);
                }}
              >
                {title && <h3 className="reading-title">{title}</h3>}
                {steps.map((step, index) => (
                  <LiturgyStepBlock key={index} step={step} />
                ))}
              </section>
            ))}
          </article>
        ))}
    </Screen>
  );
}
