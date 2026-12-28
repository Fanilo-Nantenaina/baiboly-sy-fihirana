import { useWords } from "../../application/language/store";
import { gatherEverything, isComplete, useArrivals } from "../../application/useArrivals";
import { Button } from "../atoms/Button";
import { Heading } from "../atoms/Heading";
import { ProgressBar } from "../atoms/ProgressBar";

/** Les textes de l’Église choisie, gardés sur l’appareil pour se passer du réseau. */
export function OfflineSettings() {
  const { offline: words, units } = useWords();
  const state = useArrivals();
  if (!state) return null;
  const { arrived, total, thrifty } = state;
  const size = units.size(total);
  return (
    <section className="settings-group">
      <Heading level={3}>{words.title}</Heading>
      <p className="note">
        {isComplete(state)
          ? words.complete(size)
          : words.partial(units.percent(arrived / total), size)}
      </p>
      {!isComplete(state) && <ProgressBar label={words.arrived} value={arrived} total={total} />}
      {thrifty && !isComplete(state) && (
        <Button variant="ghost" onClick={gatherEverything}>
          {words.fetchRest}
        </Button>
      )}
    </section>
  );
}
