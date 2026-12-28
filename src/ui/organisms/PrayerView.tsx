import { CONTENT_LANGUAGE } from "../../domain/language";
import { useChurch } from "../../application/church/store";
import type { ReadPrayer } from "../../domain/types";
import { LinkedText } from "../molecules/LinkedText";
import { LiturgyStepBlock } from "../molecules/LiturgyStepBlock";
import { SpokenLines } from "../molecules/SpokenLines";
import { TitleBadge } from "../molecules/TitleBadge";

/** « Mat. 6:9-13 », « Sal. 119:1, 2 » */
const REFERENCE = /^\p{L}+\.? \d+:\d/u;

interface PrayerViewProps {
  prayer: ReadPrayer;
  onPeek: (query: string) => void;
}

export function PrayerView({ prayer, onPeek }: PrayerViewProps) {
  const { church, group, title, subtitle, steps } = prayer;
  const { profiles, profile } = useChurch();
  const { short, liturgy: voices } = profiles.find(({ id }) => id === church) ?? profile;
  const links =
    subtitle && REFERENCE.test(subtitle) ? [{ at: 0, len: subtitle.length, query: subtitle }] : [];
  return (
    <article className="prayer" lang={CONTENT_LANGUAGE}>
      <TitleBadge
        part={short}
        section={group}
        name={title}
        subtitle={subtitle && <LinkedText text={subtitle} links={links} onOpen={onPeek} />}
      />
      {steps.map((step, index) =>
        step.voice === "prayer" || !voices ? (
          <section key={index} className="stanza">
            <SpokenLines step={step} onPeek={onPeek} />
          </section>
        ) : (
          <LiturgyStepBlock key={index} step={step} voices={voices} onPeek={onPeek} />
        ),
      )}
    </article>
  );
}
