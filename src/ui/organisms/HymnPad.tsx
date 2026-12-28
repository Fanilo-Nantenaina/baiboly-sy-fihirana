import { useWords } from "../../application/language/store";
import { useEffect, useState } from "react";
import { useChurch } from "../../application/church/store";
import { useHymnIndex } from "../../application/content/texts";
import { useQueue } from "../../application/useQueue";
import { hymnsTyped, PAD_DIGITS, reachableDigits } from "../../domain/hymnPad";
import type { Hymnal } from "../../domain/types";
import { Button } from "../atoms/Button";
import { Icon } from "../atoms/Icon";
import { ChosenChips } from "../molecules/ChosenChips";
import { SegmentedControl } from "../molecules/SegmentedControl";

interface HymnPadProps {
  hymnal: Hymnal;
  /** Ce que fait l’appui sur le numéro écrit. */
  action?: string;
  onOpen: (query: string) => void;
}

/** Pavé d’une main : un chant, ou tous ceux du tableau ajoutés un à un. */
export function HymnPad({ hymnal, action, onOpen }: HymnPadProps) {
  const { hymns, actions } = useWords();
  const [main] = useChurch().profile.hymnals;
  const index = useHymnIndex(hymnal.id).data ?? [];
  const [digits, setDigits] = useState("");
  const [picked, setPicked] = useState<string>();
  const board = useQueue();
  useEffect(() => setDigits(""), [hymnal.id]);
  const onPage = hymnsTyped(index, digits);
  const hymn = onPage.find(({ mark }) => mark === picked) ?? onPage[0];
  const reachable = reachableDigits(index, digits);
  const typed = hymn && `${hymnal.id} ${hymn.mark}`;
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
        label={hymns.chosen}
        items={board.items.map((query) => query.replace(`${main} `, ""))}
        onRemove={board.remove}
      />
      <button
        type="button"
        className="hymn-pad__display"
        disabled={!typed && waiting === 0}
        onClick={open}
      >
        <span className="hymn-pad__number">{digits || <Icon name="music" inked />}</span>
        <span className="hymn-pad__line" aria-live="polite">
          {hymn?.first_line ?? (waiting > 0 ? hymns.waiting(waiting) : hymnal.name)}
        </span>
        <span className="hymn-pad__open">
          <Icon name="forward" label={action ?? actions.open} />
        </span>
      </button>
      {hymn && onPage.length > 1 && (
        <SegmentedControl
          label={hymns.onPage}
          segments={onPage.map(({ mark }) => ({ value: mark, label: mark }))}
          value={hymn.mark}
          onChange={setPicked}
        />
      )}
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
          aria-label={hymns.eraseDigit}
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
        <Button variant="chip" aria-label={hymns.addAnother} disabled={!hymn} onClick={add}>
          <Icon name="add" />
        </Button>
      </div>
    </section>
  );
}
