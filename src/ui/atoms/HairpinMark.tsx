interface HairpinMarkProps {
  /** L’ouverture à chaque bout, de 0 à 1. */
  begun: number;
  ended: number;
}

const MIDDLE = 5;

/** Un soufflet : la voix enfle quand il s’ouvre, s’apaise quand il se ferme. */
export function HairpinMark({ begun, ended }: HairpinMarkProps) {
  const side = (way: 1 | -1) =>
    `M0 ${MIDDLE + way * MIDDLE * begun}L100 ${MIDDLE + way * MIDDLE * ended}`;
  return (
    <svg className="hairpin" viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden="true">
      <path d={side(-1) + side(1)} />
    </svg>
  );
}
