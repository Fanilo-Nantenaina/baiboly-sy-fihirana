import { CONTENT_LANGUAGE } from "../../domain/language";
import { Fragment, type ReactNode } from "react";
import type { LiturgySlot, Profile } from "../../domain/types";
import { slotId, type OrderedSection } from "../../domain/worship";
import { Stroke } from "../art/Stroke";
import { LiturgyStepBlock } from "../molecules/LiturgyStepBlock";
import { TitleBadge } from "../molecules/TitleBadge";
import { SolfaView } from "./SolfaView";

interface OrderOfServiceProps {
  title: string;
  subtitle?: string;
  sections: OrderedSection[];
  voices: Profile["liturgy"];
  onPlace: (id: number, element: HTMLElement | null) => void;
  onPeek: (query: string) => void;
  /** Chant ou lectures du jour, là où la liturgie les attend. */
  renderSlot?: (slot: LiturgySlot, id: string) => ReactNode;
}

/** Déroulement d’un culte : les paroles de chacun, partie après partie. */
export function OrderOfService(props: OrderOfServiceProps) {
  const { title, subtitle, sections, voices, onPlace, onPeek, renderSlot } = props;
  return (
    <article className="liturgy reader__page" data-from="fade" lang={CONTENT_LANGUAGE}>
      <TitleBadge name={title} subtitle={subtitle} />
      {sections.map(({ id, title, steps, slots = [] }) => {
        const slotsAt = (at: number) =>
          renderSlot &&
          slots.map(
            (slot, position) =>
              slot.at === at && (
                <Fragment key={position}>{renderSlot(slot, slotId(id, position))}</Fragment>
              ),
          );
        return (
          <section
            key={id}
            className="liturgy__section"
            ref={title ? (element) => onPlace(id, element) : undefined}
          >
            {title && (
              <h3 className="reading-title">
                {title}
                <Stroke shape="brush" />
              </h3>
            )}
            {steps.map((step, index) => (
              <Fragment key={index}>
                {slotsAt(index)}
                {voices && (
                  <LiturgyStepBlock step={step} voices={voices} onPeek={onPeek}>
                    {step.tune && <SolfaView tunes={[step.tune]} />}
                  </LiturgyStepBlock>
                )}
              </Fragment>
            ))}
            {slotsAt(steps.length)}
          </section>
        );
      })}
    </article>
  );
}
