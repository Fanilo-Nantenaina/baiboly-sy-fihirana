import { useWords } from "../../application/language/store";
import { isComplete, useArrivals } from "../../application/useArrivals";
import { Message } from "../atoms/Message";

/** Prévient qu’une recherche n’a pas encore pu tout lire. */
export function MissingTexts() {
  const { search, units } = useWords();
  const state = useArrivals();
  if (!state || isComplete(state)) return null;
  const { arrived, total } = state;
  return <Message>{search.partial(units.percent(arrived / (total || 1)))}</Message>;
}
