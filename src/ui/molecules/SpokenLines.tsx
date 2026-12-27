import type { LiturgyStep } from "../../domain/types";
import { LinkedText } from "./LinkedText";

interface SpokenLinesProps {
  step: LiturgyStep;
  onPeek: (query: string) => void;
}

/** Paroles ligne par ligne, leurs renvois ouverts d’un toucher. */
export function SpokenLines({ step, onPeek }: SpokenLinesProps) {
  const { lines, gestures = [], links = [] } = step;
  return lines.map((text, index) => (
    <p
      key={index}
      className={gestures.includes(index) ? "stanza__line stanza__line--gesture" : "stanza__line"}
    >
      <LinkedText text={text} links={links.filter(({ line }) => line === index)} onOpen={onPeek} />
    </p>
  ));
}
