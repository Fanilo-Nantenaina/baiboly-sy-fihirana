import { isComplete, useArrivals } from "../../application/useArrivals";
import { percent } from "../../domain/percent";
import { Message } from "../atoms/Message";

/** Prévient qu’une recherche n’a pas encore pu tout lire. */
export function MissingTexts() {
  const state = useArrivals();
  if (!state || isComplete(state)) return null;
  const { arrived, total } = state;
  return (
    <Message>
      Ny {percent(arrived / (total || 1))} amin’ny soratra no efa tonga : mety hisy valiny hafa koa
      rehefa tonga ny ambiny.
    </Message>
  );
}
