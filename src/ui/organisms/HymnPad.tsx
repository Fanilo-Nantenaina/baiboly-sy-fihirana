import { useEffect, useState } from "react";
import { useAsync } from "../../application/useAsync";
import { hymnTyped, PAD_DIGITS, reachableDigits } from "../../domain/hymnPad";
import type { Hymnal } from "../../domain/types";
import { api } from "../../infrastructure/api";
import { Button } from "../atoms/Button";
import { Icon } from "../atoms/Icon";

interface HymnPadProps {
  hymnal: Hymnal;
  onOpen: (query: string) => void;
}

/** Pavé d’une main : un chant, ou tous ceux du tableau ajoutés un à un. */
export function HymnPad({ hymnal, onOpen }: HymnPadProps) {
  const index = useAsync(() => api.hymnIndex(hymnal.id), [hymnal.id]).data ?? [];
  const [digits, setDigits] = useState("");
  const [board, setBoard] = useState<string[]>([]);
  useEffect(() => setDigits(""), [hymnal.id]);
  const hymn = hymnTyped(index, digits);
  const reachable = reachableDigits(index, digits);
  const typed = hymn ? [`${hymnal.id} ${hymn.number}`] : [];
  const queries = [...board, ...typed];
  const add = () => {
    setBoard(queries);
    setDigits("");
  };
  const open = () => {
    onOpen(queries.join(" ; "));
    setBoard([]);
    setDigits("");
  };
  return (
    <section className="hymn-pad">
      {board.length > 0 && (
        <div className="option-row" role="group" aria-label="Hira voafidy">
          {board.map((query, position) => (
            <Button
              key={`${position} ${query}`}
              variant="chip"
              className="hymn-pad__chosen"
              aria-label={`Esory ny ${query}`}
              onClick={() => setBoard(board.filter((_, other) => other !== position))}
            >
              {query.replace(/^ffpm /, "")} <Icon name="close" />
            </Button>
          ))}
        </div>
      )}
      <button
        type="button"
        className="hymn-pad__display"
        disabled={queries.length === 0}
        onClick={open}
      >
        <span className="hymn-pad__number">{digits || "–"}</span>
        <span className="hymn-pad__line" aria-live="polite">
          {hymn?.first_line ?? (board.length > 0 ? `${board.length} hira voafidy` : hymnal.name)}
        </span>
        <span className="hymn-pad__open">
          Sokafy <Icon name="forward" />
        </span>
      </button>
      <div className="hymn-pad__keys">
        {PAD_DIGITS.slice(0, 9).map((digit) => (
          <Button
            key={digit}
            variant="chip"
            disabled={!reachable.has(digit)}
            onClick={() => setDigits(digits + digit)}
          >
            {digit}
          </Button>
        ))}
        <Button
          variant="chip"
          aria-label="Fafao ny tarehimarika"
          disabled={!digits}
          onClick={() => setDigits(digits.slice(0, -1))}
        >
          <Icon name="backspace" />
        </Button>
        <Button
          variant="chip"
          disabled={!reachable.has("0")}
          onClick={() => setDigits(`${digits}0`)}
        >
          0
        </Button>
        <Button variant="chip" aria-label="Ampio hira hafa" disabled={!hymn} onClick={add}>
          <Icon name="add" />
        </Button>
      </div>
    </section>
  );
}
