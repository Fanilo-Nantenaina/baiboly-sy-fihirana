import { Fragment } from "react";
import type { LiturgyStep, Profile, Voice } from "../../domain/types";
import { ContentCard } from "../atoms/ContentCard";
import { LinkedText } from "./LinkedText";

type Voices = NonNullable<Profile["liturgy"]>;

const voicesOf = ({ pastor, assembly, all, leader }: Voices): Record<Voice, string> => ({
  rubric: "",
  pastor,
  assembly,
  all,
  leader,
  hymn: "Hira",
  prayer: "Vavaka",
});

interface LiturgyStepBlockProps {
  step: LiturgyStep;
  voices: Voices;
  onPeek: (query: string) => void;
}

const SPOKEN_BY_ALL: Voice[] = ["assembly", "all"];

export function LiturgyStepBlock({ step, voices, onPeek }: LiturgyStepBlockProps) {
  const { voice, sung, key, lines, gestures = [], links = [] } = step;
  const linked = (text: string, index: number) => (
    <LinkedText text={text} links={links.filter(({ line }) => line === index)} onOpen={onPeek} />
  );
  if (voice === "rubric") {
    return (
      <p className="summary summary--rubric">
        {lines.map((line, index) => (
          <Fragment key={index}>
            {index > 0 && " "}
            {linked(line, index)}
          </Fragment>
        ))}
      </p>
    );
  }
  return (
    <ContentCard
      label={
        <>
          {voicesOf(voices)[voice]}
          {sung && " ♪"}
          {key && <small> {key}</small>}
        </>
      }
      tone={SPOKEN_BY_ALL.includes(voice) ? "accent" : "plain"}
    >
      {lines.map((line, index) => (
        <p
          key={index}
          className={
            gestures.includes(index) ? "stanza__line stanza__line--gesture" : "stanza__line"
          }
        >
          {linked(line, index)}
        </p>
      ))}
    </ContentCard>
  );
}
