import { Fragment, memo, type CSSProperties, type MouseEvent } from "react";
import type { Bar } from "../../domain/solfa/score";
import { isSung, type StaffRow } from "../../domain/solfa/underlay";
import { PulseText } from "../atoms/PulseText";
import { SolfaMarks } from "./SolfaMarks";
import { ROWS_ABOVE, SolfaSigns } from "./SolfaSigns";

interface SolfaBarProps {
  bar: Bar;
  rows: StaffRow[];
  label: string;
  /** Rang du temps en cours dans cette mesure ; -1 s’il est ailleurs. */
  beat: number;
  start: number;
  /** Strophes qui se chantent ; aucune quand la musique joue seule, absentes à l’arrêt. */
  turn?: number[];
  keyOf: (key: string) => string;
  /** Toucher les paroles d’une strophe la fait chanter. */
  onPlay: (start: number, verse?: number) => void;
}

/** « *a* » marque une voyelle écrite qui ne se chante pas. */
const syllablesOf = (text: string) =>
  text.split("*").map((part, index) => (index % 2 ? <em key={index}>{part}</em> : part));

export const SolfaBar = memo(function SolfaBar(props: SolfaBarProps) {
  const { bar, rows, label, beat, start, turn, keyOf, onPlay } = props;
  const beats = [...bar.beats];
  const voices = rows.flatMap((row, line) =>
    typeof row === "string" ? [line + ROWS_ABOVE + 1] : [],
  );
  const span = { gridRow: `${voices[0]} / ${voices[voices.length - 1] + 1}` };
  const now = { ...span, gridColumn: beat * 2 + 2 };
  const style = { "--beats": beats.length } as CSSProperties;
  const play = (event: MouseEvent) => {
    const words = (event.target as HTMLElement).closest<HTMLElement>("[data-verse]");
    onPlay(start, words ? Number(words.dataset.verse) : undefined);
  };
  /** Rang de la ligne dans sa pile de paroles. */
  let rank = 0;
  return (
    <button
      type="button"
      className="solfa-bar"
      data-recited={bar.recited && true}
      aria-label={label}
      style={style}
      onClick={play}
    >
      <SolfaMarks marks={bar.marks} ends={bar.ends} />
      <span className="solfa-bar__grid">
        <SolfaSigns bar={bar} keyOf={keyOf} />
        {beat >= 0 && <i className="solfa-bar__now" style={now} />}
        <i className="solfa-bar__start" style={span} />
        {rows.map((row, line) => {
          const gridRow = line + ROWS_ABOVE + 1;
          if (typeof row === "string") {
            rank = 0;
            return (
              <Fragment key={line}>
                <b className="solfa-bar__voice" style={{ gridRow }}>
                  {row}
                </b>
                {beats.map((sign, index) => (
                  <Fragment key={index}>
                    {(sign !== " " || index > 0) && (
                      <i
                        className="solfa-bar__sign"
                        data-strong={sign !== ":"}
                        style={{ gridRow, gridColumn: index * 2 + 1 }}
                      >
                        {sign === ":" ? sign : ""}
                      </i>
                    )}
                    <span
                      className="solfa-bar__pulse"
                      data-row={row}
                      style={{ gridRow, gridColumn: index * 2 + 2 }}
                    >
                      <PulseText pulse={bar.lines[line][index]} />
                    </span>
                  </Fragment>
                ))}
              </Fragment>
            );
          }
          const alone = !("verse" in row) || row.alone;
          const own = "verse" in row ? row.verse : undefined;
          const numbered = alone || rows.some((it) => typeof it !== "string" && it !== row);
          const sung = !!turn?.length && (isSung(row, turn) || !numbered);
          const striped = rank++ % 2 === 1 && own !== undefined;
          return (
            <span
              key={line}
              className="solfa-bar__verse"
              data-verse={own}
              data-sung={turn === undefined ? undefined : sung}
            >
              {striped && <i className="solfa-bar__stripe" style={{ gridRow }} />}
              {numbered && own !== undefined && (
                <b className="solfa-bar__number" style={{ gridRow }}>
                  {own}.
                </b>
              )}
              {beats.map((_, index) => (
                <span
                  key={index}
                  className="solfa-bar__word"
                  data-now={sung && index === beat}
                  style={{ gridRow, gridColumn: index * 2 + 2 }}
                >
                  {syllablesOf(bar.lines[line][index])}
                </span>
              ))}
            </span>
          );
        })}
        {!bar.open && <i className="solfa-bar__end" data-double={bar.double} style={span} />}
      </span>
    </button>
  );
});
