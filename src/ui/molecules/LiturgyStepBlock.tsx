import { Fragment, type ReactNode } from "react";
import { voiceNames, type Voices } from "../../domain/liturgy";
import type { LiturgyStep, Voice } from "../../domain/types";
import { LinkedText } from "./LinkedText";
import { SpokenLines } from "./SpokenLines";

interface LiturgyStepBlockProps {
  step: LiturgyStep;
  voices: Voices;
  onPeek: (query: string) => void;
  /** La partition, à la place des paroles. */
  children?: ReactNode;
}

const SPOKEN_BY_ALL: Voice[] = ["assembly", "all"];

export function LiturgyStepBlock({ step, voices, onPeek, children }: LiturgyStepBlockProps) {
  const { voice, speaker, sung, key, lines, links = [] } = step;
  if (voice === "rubric") {
    return (
      <p className="summary summary--rubric">
        {lines.map((text, index) => (
          <Fragment key={index}>
            {index > 0 && " "}
            <LinkedText
              text={text}
              links={links.filter(({ line }) => line === index)}
              onOpen={onPeek}
            />
          </Fragment>
        ))}
      </p>
    );
  }
  return (
    <section className="step" data-shared={SPOKEN_BY_ALL.includes(voice)}>
      <span className="step__voice">
        {speaker ?? voiceNames(voices)[voice]}
        {sung && " ♪"}
        {key && !children && <small> {key}</small>}
      </span>
      {children ?? <SpokenLines step={step} onPeek={onPeek} />}
    </section>
  );
}
