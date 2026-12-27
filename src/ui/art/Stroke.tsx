const STROKES = {
  /** Trait de pinceau sous un titre. */
  brush: { box: "0 0 120 12", path: "M3 7C32 2 78 2 117 5M28 10C54 7 78 7 98 9" },
  /** Flèche bouclée vers une suite qui défile. */
  arrow: {
    box: "0 0 62 24",
    path: "M2 14C10 4 20 3 20 10s-10 8-9 2S26 4 38 9s14 6 20 5M52 8l7 6-8 5",
  },
  /** Vague de part et d’autre d’une référence. */
  wave: { box: "0 0 26 10", path: "M2 6c4-5 8-5 11-1s7 4 11-1" },
  /** Éclat au coin d’un titre. */
  spark: { box: "0 0 26 22", path: "M5 16 2 14M9 9 7 3M16 8l5-5M18 15l6-1" },
} as const;

/** Trait à main levée, qui se dessine en arrivant. */
export function Stroke({ shape }: { shape: keyof typeof STROKES }) {
  const { box, path } = STROKES[shape];
  return (
    <svg className={`stroke stroke--${shape}`} viewBox={box} aria-hidden>
      <path d={path} pathLength="1" />
    </svg>
  );
}
