import { useWords } from "../../application/language/store";
import { useNextSunday } from "../../application/church/useNextSunday";
import { useNavigation } from "../../application/navigation/store";
import { dayReferences } from "../../domain/sunday";
import { Rosette } from "../art/Rosette";
import { Icon } from "../atoms/Icon";
import { ReferenceLine } from "../atoms/ReferenceLine";

/** Le dimanche ou la fête qui vient, avec ses lectures. */
export function NextSundayCard() {
  const { dates } = useWords();
  const { show } = useNavigation();
  const sunday = useNextSunday();
  if (!sunday) return null;
  const { celebration, readings } = sunday;
  return (
    <button type="button" className="sunday-card" onClick={() => show("sunday")}>
      <Rosette />
      <Icon name="church" inked />
      <span className="sunday-card__body">
        <strong>{celebration.name}</strong>
        <span className="sunday-card__date">{dates.day(celebration.date)}</span>
        {readings.length > 0 && (
          <span className="sunday-card__readings">
            <ReferenceLine references={dayReferences(readings)} />
          </span>
        )}
      </span>
    </button>
  );
}
