import { useRef } from "react";
import { useAsync } from "../../application/useAsync";
import { api } from "../../infrastructure/api";
import { Button } from "../atoms/Button";
import { LiturgyStepBlock } from "../molecules/LiturgyStepBlock";
import { SettingsButton } from "../molecules/SettingsButton";
import { TitleBadge } from "../molecules/TitleBadge";
import { Screen } from "../templates/Screen";

export function LiturgyPage() {
  const services = useAsync(api.liturgy, []);
  const sections = useRef(new Map<string, HTMLElement>());
  const titled = (services.data ?? []).flatMap((service, s) =>
    service.sections.flatMap(({ title }, i) => (title ? [{ id: `${s}-${i}`, title }] : [])),
  );
  const toolbar = titled.length > 0 && (
    <nav className="section-strip" aria-label="Fizaran’ny litorjia">
      {titled.map(({ id, title }) => (
        <Button
          key={id}
          variant="chip"
          onClick={() => sections.current.get(id)?.scrollIntoView({ block: "start" })}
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
      scrollKey={services.data ? "liturgy" : "loading"}
    >
      {services.data?.map((service, s) => (
        <article key={service.title} className="liturgy">
          <TitleBadge name={service.title} />
          {service.sections.map((section, i) => (
            <section
              key={i}
              className="liturgy__section"
              ref={(element) => {
                if (element) sections.current.set(`${s}-${i}`, element);
              }}
            >
              {section.title && <h3 className="reading-title">{section.title}</h3>}
              {section.steps.map((step, stepIndex) => (
                <LiturgyStepBlock key={stepIndex} step={step} />
              ))}
            </section>
          ))}
        </article>
      ))}
    </Screen>
  );
}
