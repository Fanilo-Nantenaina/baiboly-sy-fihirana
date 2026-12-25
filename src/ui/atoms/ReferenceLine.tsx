import { Fragment } from "react";

/** Références à la suite ; la ligne ne se coupe qu’entre deux d’entre elles. */
export function ReferenceLine({ references }: { references: string[] }) {
  return references.map((reference, index) => (
    <Fragment key={`${index} ${reference}`}>
      {index > 0 && " · "}
      <span className="unbroken">{reference}</span>
    </Fragment>
  ));
}
