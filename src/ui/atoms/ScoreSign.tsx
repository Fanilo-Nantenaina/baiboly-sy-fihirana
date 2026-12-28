import type { Sign } from "../../domain/solfa/score";

const SHAPES: Partial<Record<Sign[0], { line: string; dots: [x: number, y: number][] }>> = {
  fermata: { line: "M3 19C3 6 21 6 21 19", dots: [[12, 17]] },
  segno: {
    line: "M16.500 7.500C15 3.500 8 4 8.500 8S16 12 15.500 16 9 20.500 7.500 16.500M5.500 21 18.500 3",
    dots: [
      [6, 12],
      [18, 12],
    ],
  },
};
const TEXTS: Partial<Record<Sign[0], string>> = {
  bis: ":,:",
  breath: ",",
  accent: ">",
  marcato: "^",
};

/** Un signe de partition ; « segno2 » porte son numéro. */
export function ScoreSign({ kind }: { kind: Sign[0] }) {
  const [, name, number] = /^(\D+)(.*)$/.exec(kind) ?? ["", kind, ""];
  const shape = SHAPES[name as Sign[0]];
  if (!shape) return <span data-sign={name}>{TEXTS[name as Sign[0]]}</span>;
  return (
    <span data-sign={name}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d={shape.line} />
        {shape.dots.map(([x, y]) => (
          <circle key={x} cx={x} cy={y} r={1.7} />
        ))}
      </svg>
      {number}
    </span>
  );
}
