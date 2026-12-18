import { useState } from "react";
import { today } from "../../application/calendar";
import { useNavigation } from "../../application/navigation";
import type { Settings } from "../../application/settings";
import { useAsync } from "../../application/useAsync";
import { api } from "../../infrastructure/api";
import type { CalendarDate, SeriesSetting } from "../../domain/types";
import { Button } from "../atoms/Button";
import { Message } from "../atoms/Message";
import { OptionGroup } from "../molecules/OptionGroup";
import { SundayCard } from "../organisms/SundayCard";
import { Screen } from "../templates/Screen";
import { SettingsButton } from "../molecules/SettingsButton";

const UNKNOWN_SERIES: SeriesSetting = { liturgical_year: 0, series: 1 };

function shift(date: CalendarDate, weeks: number): CalendarDate {
  const moved = new Date(date.year, date.month - 1, date.day + weeks * 7);
  return { year: moved.getFullYear(), month: moved.getMonth() + 1, day: moved.getDate() };
}

interface SundayPageProps {
  settings: Settings;
  onSeries: (series: SeriesSetting) => void;
}

export function SundayPage({ settings, onSeries }: SundayPageProps) {
  const { open } = useNavigation();
  const [weeks, setWeeks] = useState(0);
  const setting = settings.series ?? UNKNOWN_SERIES;
  const sunday = useAsync(() => api.sunday(shift(today(), weeks), setting), [weeks, setting]);
  const toolbar = (
    <div className="pager">
      <Button variant="ghost" onClick={() => setWeeks(weeks - 1)}>
        ‹ Teo aloha
      </Button>
      <Button variant="ghost" disabled={weeks === 0} onClick={() => setWeeks(0)}>
        Anio
      </Button>
      <Button variant="ghost" onClick={() => setWeeks(weeks + 1)}>
        Manaraka ›
      </Button>
    </div>
  );
  return (
    <Screen title="Perikopa" actions={<SettingsButton />} toolbar={toolbar} error={sunday.error}>
      {!settings.series && sunday.data && (
        <>
          <Message>
            Andiany fahafiry no ampiasain’ny fiangonanao amin’ity taona litorjika ity ?
          </Message>
          <OptionGroup
            label="Andiany"
            options={[1, 2, 3].map((n) => ({ value: n, label: ["I", "II", "III"][n - 1] }))}
            value={0}
            onChange={(series) =>
              onSeries({ liturgical_year: sunday.data!.celebration.liturgical_year, series })
            }
          />
        </>
      )}
      {settings.series && sunday.data && <SundayCard sunday={sunday.data} onOpen={open} />}
    </Screen>
  );
}
