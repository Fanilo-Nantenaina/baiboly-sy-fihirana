import { useState } from "react";
import { formatDate } from "../../application/calendar";
import { useChurch } from "../../application/church/store";
import { useSeries } from "../../application/church/useSeries";
import { useSettings } from "../../application/settings/store";
import { useToast } from "../../application/toast";
import { Button } from "../atoms/Button";
import { Heading } from "../atoms/Heading";
import { SegmentedControl } from "../molecules/SegmentedControl";
import { SettingRow } from "../molecules/SettingRow";

function SeriesRow() {
  const { settings, update } = useSettings();
  const series = useSeries();
  return (
    <SettingRow
      title="Andiany perikopa"
      detail={
        series
          ? `Andiany ${"I".repeat(series.series)} tamin’ny taona litorjika ${series.liturgical_year}`
          : "Tsy mbola voafidy"
      }
    >
      {settings.series && (
        <Button variant="ghost" onClick={() => update({ series: null })}>
          Avereno
        </Button>
      )}
    </SettingRow>
  );
}

function FreshnessRow() {
  const { freshness, updateReadings } = useChurch();
  const showToast = useToast();
  const [searching, setSearching] = useState(false);
  if (!freshness) return null;
  const { until, checked } = freshness;
  const refresh = () => {
    setSearching(true);
    updateReadings()
      .then(
        () => showToast("Vaovao ny perikopa"),
        () => showToast("Tsy azo ny tranonkalan’ny FJKM. Jereo ny aterineto."),
      )
      .finally(() => setSearching(false));
  };
  return (
    <SettingRow
      title={until ? `Perikopa hatramin’ny ${formatDate(until)}` : "Perikopa"}
      detail={
        checked
          ? `Nojerena farany ny ${formatDate(checked)}`
          : "Havaozina ho azy avy amin’ny tranonkalan’ny FJKM"
      }
    >
      <Button variant="ghost" disabled={searching} onClick={refresh}>
        {searching ? "Mitady…" : "Havaozy"}
      </Button>
    </SettingRow>
  );
}

export function ChurchSettings() {
  const { profile, profiles } = useChurch();
  const { settings, update } = useSettings();
  return (
    <section className="settings-group">
      <Heading level={3} subtitle={profile.name}>
        Fiangonana
      </Heading>
      <SegmentedControl
        label="Fiangonana"
        segments={profiles.map(({ id, short }) => ({ value: id, label: short }))}
        value={settings.profile}
        onChange={(id) => update({ profile: id })}
      />
      {profile.lectionary.cycle === "series" && <SeriesRow />}
      <FreshnessRow />
    </section>
  );
}
