import { useAsync } from "../../application/useAsync";
import { api } from "../../infrastructure/api";
import { Heading } from "../atoms/Heading";
import { LiturgyStepBlock } from "../molecules/LiturgyStepBlock";
import { Screen } from "../templates/Screen";
import { SettingsButton } from "../molecules/SettingsButton";

export function LiturgyPage() {
  const services = useAsync(api.liturgy, []);
  return (
    <Screen title="Litorjia" actions={<SettingsButton />} error={services.error}>
      {services.data?.map((service) => (
        <article key={service.title} className="liturgy">
          <Heading level={2}>{service.title}</Heading>
          {service.sections.map((section, index) => (
            <section key={`${section.title}-${index}`} className="liturgy__section">
              {section.title && <Heading level={3}>{section.title}</Heading>}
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
