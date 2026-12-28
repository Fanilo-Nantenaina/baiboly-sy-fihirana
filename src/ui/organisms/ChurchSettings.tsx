import { useWords } from "../../application/language/store";
import { useState } from "react";
import { useChurch } from "../../application/church/store";
import { useSeries } from "../../application/church/useSeries";
import { useSettings } from "../../application/settings/store";
import { useAttempt } from "../../application/useAttempt";
import { Button } from "../atoms/Button";
import { Heading } from "../atoms/Heading";
import { SegmentedControl } from "../molecules/SegmentedControl";
import { SettingRow } from "../molecules/SettingRow";

function SeriesRow() {
  const { churchSettings: words, sunday, actions } = useWords();
  const { settings, update } = useSettings();
  const series = useSeries();
  return (
    <SettingRow
      title={sunday.seriesTitle}
      detail={
        series
          ? words.seriesOf(sunday.series([series.series]), series.liturgical_year)
          : words.noSeries
      }
    >
      {settings.series && (
        <Button variant="ghost" onClick={() => update({ series: null })}>
          {actions.restore}
        </Button>
      )}
    </SettingRow>
  );
}

function FreshnessRow() {
  const { churchSettings: words, dates } = useWords();
  const { freshness, updateReadings } = useChurch();
  const attempt = useAttempt();
  const [searching, setSearching] = useState(false);
  if (!freshness) return null;
  const { until, checked } = freshness;
  const refresh = () => {
    setSearching(true);
    void attempt(
      updateReadings().then(() => words.refreshed),
      words.notRefreshed,
    ).finally(() => setSearching(false));
  };
  return (
    <SettingRow
      title={until ? words.readingsUntil(dates.date(until)) : words.readings}
      detail={checked ? words.checkedOn(dates.date(checked)) : words.updatesItself}
    >
      <Button variant="ghost" disabled={searching} onClick={refresh}>
        {searching ? words.refreshing : words.refresh}
      </Button>
    </SettingRow>
  );
}

export function ChurchSettings() {
  const { church } = useWords();
  const { profile, profiles } = useChurch();
  const { settings, update } = useSettings();
  return (
    <section className="settings-group">
      <Heading level={3} subtitle={profile.name}>
        {church.title}
      </Heading>
      <SegmentedControl
        label={church.title}
        segments={profiles.map(({ id, short }) => ({ value: id, label: short }))}
        value={settings.profile}
        onChange={(id) => update({ profile: id })}
      />
      {profile.lectionary.cycle === "series" && <SeriesRow />}
      <FreshnessRow />
    </section>
  );
}
