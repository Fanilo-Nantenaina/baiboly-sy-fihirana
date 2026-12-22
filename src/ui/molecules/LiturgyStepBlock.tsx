import type { LiturgyStep, Profile, Voice } from "../../domain/types";
import { ContentCard } from "../atoms/ContentCard";

type Voices = NonNullable<Profile["liturgy"]>;

const voicesOf = ({ pastor, assembly, leader }: Voices): Record<Voice, string> => ({
  rubric: "",
  pastor,
  assembly,
  all: `${pastor} sy ${assembly}`,
  leader,
  hymn: "Hira",
});

interface LiturgyStepBlockProps {
  step: LiturgyStep;
  voices: Voices;
}

const SPOKEN_BY_ALL: Voice[] = ["assembly", "all"];

export function LiturgyStepBlock({ step, voices }: LiturgyStepBlockProps) {
  const { voice, sung, key, lines } = step;
  if (voice === "rubric") return <p className="summary summary--rubric">{lines.join(" ")}</p>;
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
        <p key={index} className="stanza__line">
          {line}
        </p>
      ))}
    </ContentCard>
  );
}
