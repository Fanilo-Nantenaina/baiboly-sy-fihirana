import { useWords } from "../../application/language/store";
import { isComplete, spareData, useArrivals } from "../../application/useArrivals";
import { Heading } from "../atoms/Heading";
import { ProgressBar } from "../atoms/ProgressBar";
import { Switch } from "../atoms/Switch";
import { SettingRow } from "../molecules/SettingRow";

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
      <SettingRow title={words.thrifty}>
        <Switch label={words.thrifty} checked={thrifty} onChange={spareData} />
      </SettingRow>
    </section>
  );
}
