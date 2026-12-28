import type { Bar } from "../../domain/solfa/score";

/** « 1. », « 2 - 3. » : la fin de ces passages seulement. */
const VOLTA = /^\d(?: ?- ?\d)?\.$/;
/** « D.S.2 » renvoie au deuxième signe. */
const spaced = (end: string) => end.replace(/\.(\d)/, ". $1");

/** Au-dessus d’une mesure : les nuances, la fin d’un passage, et le renvoi qui la suit. */
export function SolfaMarks({ marks = [], ends = [] }: Pick<Bar, "marks" | "ends">) {
  if (marks.length + ends.length === 0) return null;
  const volta = marks.find((mark) => VOLTA.test(mark));
  const nuances = marks.filter((mark) => mark !== volta);
  return (
    <span className="solfa-bar__marks" data-volta={volta !== undefined}>
      {volta && <b>{volta}</b>}
      <em>{nuances.join(" · ")}</em>
      {ends.length > 0 && <strong>{ends.map(spaced).join(" · ")}</strong>}
    </span>
  );
}
