import { isComplete, useArrivals } from "../../application/useArrivals";
import { percent } from "../../domain/percent";
import { inMegabytes } from "../../domain/size";
import { arrivals } from "../../infrastructure/arrivals";
import { Button } from "../atoms/Button";
import { Heading } from "../atoms/Heading";
import { ProgressBar } from "../atoms/ProgressBar";

/** Les textes de l’Église choisie, gardés sur l’appareil pour se passer du réseau. */
export function OfflineSettings() {
  const state = useArrivals();
  if (!state) return null;
  const { arrived, total, thrifty } = state;
  const size = inMegabytes(total);
  return (
    <section className="settings-group">
      <Heading level={3}>Tsy misy aterineto</Heading>
      <p className="note">
        {isComplete(state)
          ? `Tonga avokoa ny soratra (${size}) : azo vakina na aiza na aiza, na tsy misy aterineto aza.`
          : `Tonga ny ${percent(arrived / total)} amin’ny soratra (${size}).`}
      </p>
      {!isComplete(state) && (
        <ProgressBar label="Soratra efa tonga" value={arrived} total={total} />
      )}
      {thrifty && !isComplete(state) && (
        <Button variant="ghost" onClick={arrivals.everything}>
          Alaina avokoa ny ambiny
        </Button>
      )}
    </section>
  );
}
