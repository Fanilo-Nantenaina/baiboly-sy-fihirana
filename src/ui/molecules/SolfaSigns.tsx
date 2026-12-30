import { pickupWithin } from "../../domain/solfa/pulse";
import type { Bar, Hairpin, Sign } from "../../domain/solfa/score";
import { HairpinMark } from "../atoms/HairpinMark";
import { ScoreSign } from "../atoms/ScoreSign";

interface SolfaSignsProps {
  bar: Bar;
  /** « Do dia G », dans la hauteur choisie. */
  keyOf: (key: string) => string;
}

const KEY_ROW = 1;
const SIGN_ROW = 2;
/** Les lignes de la grille au-dessus des voix. */
export const ROWS_ABOVE = 2;

const isHairpin = (sign: Sign | Hairpin): sign is Hairpin => sign[0] === "<" || sign[0] === ">";
const columnOf = (beat: number) => beat * 2 + 2;

/** Les signes, chacun au-dessus de son temps. */
export function SolfaSigns({ bar, keyOf }: SolfaSignsProps) {
  const signs = bar.signs ?? [];
  const single = signs.filter((sign): sign is Sign => !isHairpin(sign));
  const beats = [...new Set(single.map(([, beat]) => beat))];
  return (
    <>
      {bar.keys?.map(([beat, key]) => {
        const late = beat * 2 >= bar.beats.length && beat > 0;
        const gridColumn = late ? `1 / ${columnOf(beat) + 1}` : `${columnOf(beat)} / -1`;
        return (
          <b
            key={beat}
            className="solfa-bar__key"
            data-late={late}
            style={{ gridRow: KEY_ROW, gridColumn }}
          >
            {keyOf(key)}
          </b>
        );
      })}
      {signs.filter(isHairpin).map(([, from, to, begun, ended], index) => (
        <span
          key={index}
          className="solfa-bar__hairpin"
          style={{ gridRow: SIGN_ROW, gridColumn: `${columnOf(from)} / ${columnOf(to) + 1}` }}
        >
          <HairpinMark begun={begun} ended={ended} />
        </span>
      ))}
      {beats.map((beat) => (
        <span
          key={beat}
          className="solfa-bar__above"
          data-early={pickupWithin(bar.lines[0]?.[beat] ?? "") !== undefined}
          style={{ gridRow: SIGN_ROW, gridColumn: columnOf(beat) }}
        >
          {single
            .filter(([, at]) => at === beat)
            .map(([kind]) => (
              <ScoreSign key={kind} kind={kind} />
            ))}
        </span>
      ))}
    </>
  );
}
