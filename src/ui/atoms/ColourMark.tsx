import type { DayColour } from "../../domain/types";

interface ColourMarkProps {
  colour: DayColour;
  name: string;
}

/** Couleur du jour : une pastille, et son nom pour qui ne la distingue pas. */
export function ColourMark({ colour, name }: ColourMarkProps) {
  return (
    <span className="colour-mark" data-colour={colour}>
      {name}
    </span>
  );
}
