import { useNextSunday } from "../../application/church/useNextSunday";
import { useNavigation } from "../../application/navigation/store";
import { formatDay } from "../../domain/dates";
import { Icon } from "../atoms/Icon";
import { ReferenceLine } from "../atoms/ReferenceLine";

/** Le dimanche ou la fête qui vient, avec ses lectures. */
export function NextSundayCard() {
  const { show } = useNavigation();
  const sunday = useNextSunday();
  if (!sunday) return null;
  const { celebration, readings } = sunday;
  return (
    <button type="button" className="sunday-card" onClick={() => show("sunday")}>
      <Icon name="calendar" />
      <span>
        <strong>{celebration.name}</strong>
        <span className="sunday-card__date">{formatDay(celebration.date)}</span>
        {readings.length > 0 && (
          <span className="sunday-card__readings">
            <ReferenceLine references={readings.map(({ reference }) => reference)} />
          </span>
        )}
      </span>
    </button>
  );
}
