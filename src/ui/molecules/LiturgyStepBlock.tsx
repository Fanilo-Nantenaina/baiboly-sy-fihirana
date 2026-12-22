import type { LiturgyStep, Voice } from "../../domain/types";
import { ContentCard } from "../atoms/ContentCard";

const VOICES: Record<Voice, string> = {
  rubric: "",
  pastor: "Pastora",
  assembly: "Fiangonana",
  all: "Pastora sy Fiangonana",
  leader: "Mpitarika",
  hymn: "Hira",
};

const SPOKEN_BY_ALL: Voice[] = ["assembly", "all"];

export function LiturgyStepBlock({ step: { voice, sung, key, lines } }: { step: LiturgyStep }) {
  if (voice === "rubric") return <p className="summary summary--rubric">{lines.join(" ")}</p>;
  return (
    <ContentCard
      label={
        <>
          {VOICES[voice]}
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
