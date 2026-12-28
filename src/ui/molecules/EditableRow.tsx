import { useWords } from "../../application/language/store";
import type { CSSProperties, ReactNode } from "react";
import { Button } from "../atoms/Button";
import { Icon } from "../atoms/Icon";

interface EditableRowProps {
  /** Désigne la ligne pendant qu’elle glisse vers sa nouvelle place. */
  id: string;
  label: string;
  first: boolean;
  last: boolean;
  onShift: (step: -1 | 1) => void;
  /** Autre action de la ligne : retirer, montrer. */
  children: ReactNode;
}

/** Ligne d’une liste que l’on ordonne. */
export function EditableRow({ id, label, first, last, onShift, children }: EditableRowProps) {
  const { actions } = useWords();
  const style = { "--row": `row-${id.replace(/\W/g, "-")}` } as CSSProperties;
  return (
    <li className="editable-row" style={style}>
      <span className="editable-row__label">{label}</span>
      <Button
        variant="ghost"
        aria-label={actions.raise(label)}
        disabled={first}
        onClick={() => onShift(-1)}
      >
        <Icon name="up" />
      </Button>
      <Button
        variant="ghost"
        aria-label={actions.lower(label)}
        disabled={last}
        onClick={() => onShift(1)}
      >
        <Icon name="down" />
      </Button>
      {children}
    </li>
  );
}
