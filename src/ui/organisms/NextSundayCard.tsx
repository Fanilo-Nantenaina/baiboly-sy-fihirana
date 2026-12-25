import { useChurch } from "../../application/church/store";
import { useSeries } from "../../application/church/useSeries";
import { useNavigation } from "../../application/navigation/store";
import { UNKNOWN_SERIES } from "../../application/settings/model";
import { useAsync } from "../../application/useAsync";
import { useToday } from "../../application/useNow";
import { formatDay } from "../../domain/dates";
import { knownReadings } from "../../domain/sunday";
import { api } from "../../infrastructure/api";
import { Icon } from "../atoms/Icon";
import { ReferenceLine } from "../atoms/ReferenceLine";

/** Le dimanche ou la fête qui vient, avec ses lectures. */
export function NextSundayCard() {
  const { show } = useNavigation();
  const { revision } = useChurch();
  const series = useSeries();
  const setting = series ?? UNKNOWN_SERIES;
  const day = useToday();
  const sunday = useAsync(() => api.sunday(day, "forward", setting), [day, setting, revision]).data;
  if (!sunday) return null;
  const { celebration } = sunday;
  const references = knownReadings(sunday, series !== null).map(({ reference }) => reference);
  return (
    <button type="button" className="sunday-card" onClick={() => show("sunday")}>
      <Icon name="calendar" />
      <span>
        <strong>{celebration.name}</strong>
        <span className="sunday-card__date">{formatDay(celebration.date)}</span>
        {references.length > 0 && (
          <span className="sunday-card__readings">
            <ReferenceLine references={references} />
          </span>
        )}
      </span>
    </button>
  );
}
