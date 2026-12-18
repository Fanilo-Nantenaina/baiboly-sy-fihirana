import type { LiturgyStep, Voice } from "../../domain/types";

const VOICES: Record<Voice, string> = {
  rubric: "",
  pastor: "Pastora",
  assembly: "Fiangonana",
  all: "Pastora sy Fiangonana",
  leader: "Mpitarika",
  hymn: "Hira",
};

export function LiturgyStepBlock({ step }: { step: LiturgyStep }) {
  if (step.voice === "rubric") {
    return <p className="rubric">{step.lines.join(" ")}</p>;
  }
  return (
    <div className={`liturgy-step liturgy-step--${step.voice}`}>
      <span className="liturgy-step__voice">
        {VOICES[step.voice]}
        {step.sung && " ♪"}
        {step.key && <span className="liturgy-step__key"> {step.key}</span>}
      </span>
      {step.lines.map((line, index) => (
        <p key={index}>{line}</p>
      ))}
    </div>
  );
}
