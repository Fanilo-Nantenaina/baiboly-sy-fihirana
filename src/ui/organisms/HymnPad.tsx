import { useEffect, useState } from "react";
import { useAsync } from "../../application/useAsync";
import { useQueue } from "../../application/useQueue";
import { hymnTyped, PAD_DIGITS, reachableDigits } from "../../domain/hymnPad";
import type { Hymnal } from "../../domain/types";
import { api } from "../../infrastructure/api";
import { Button } from "../atoms/Button";
import { Icon } from "../atoms/Icon";
import { ChosenChips } from "../molecules/ChosenChips";

interface HymnPadProps {
  hymnal: Hymnal;
  onOpen: (query: string) => void;
}

/** Pavé d’une main : un chant, ou tous ceux du tableau ajoutés un à un. */
export function HymnPad({ hymnal, onOpen }: HymnPadProps) {
  const index = useAsync(() => api.hymnIndex(hymnal.id), [hymnal.id]).data ?? [];
  const [digits, setDigits] = useState("");
  const board = useQueue();
  useEffect(() => setDigits(""), [hymnal.id]);
  const hymn = hymnTyped(index, digits);
  const reachable = reachableDigits(index, digits);
  const typed = hymn && `${hymnal.id} ${hymn.number}`;
  const waiting = board.items.length;
  const add = () => {
    if (typed) board.add(typed);
    setDigits("");
  };
  const open = () => {
    onOpen(board.take(typed));
    setDigits("");
  };
  return (
    <section className="hymn-pad">
      <ChosenChips
        label="Hira voafidy"
        items={board.items.map((query) => query.replace(/^ffpm /, ""))}
        onRemove={board.remove}
      />
      <button
        type="button"
        className="hymn-pad__display"
        disabled={!typed && waiting === 0}
        onClick={open}
      >
        <span className="hymn-pad__number">{digits || "–"}</span>
        <span className="hymn-pad__line" aria-live="polite">
          {hymn?.first_line ?? (waiting > 0 ? `${waiting} hira voafidy` : hymnal.name)}
        </span>
        <span className="hymn-pad__open">
          Sokafana <Icon name="forward" />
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
