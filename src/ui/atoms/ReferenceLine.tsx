import { useWords } from "../../application/language/store";
import { Fragment } from "react";

/** Références à la suite, celles au choix réunies ; la ligne ne se coupe qu’entre deux textes. */
export function ReferenceLine({ references }: { references: string[][] }) {
  const { or } = useWords();
  return references.map((choices, index) => (
    <Fragment key={`${index} ${choices[0]}`}>
      {index > 0 && " · "}
      <span className="unbroken">{choices.join(` ${or} `)}</span>
    </Fragment>
  ));
}
