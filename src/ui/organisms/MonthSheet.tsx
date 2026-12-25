import { useEffect, useState } from "react";
import { today } from "../../application/calendar";
import { useChurch } from "../../application/church/store";
import { useSeries } from "../../application/church/useSeries";
import { useAsync } from "../../application/useAsync";
import { formatMonth, MONTHS, plusMonths, type Month } from "../../domain/dates";
import type { CalendarDate } from "../../domain/types";
import { api } from "../../infrastructure/api";
import { Button } from "../atoms/Button";
import { Icon } from "../atoms/Icon";
import { ReferenceLine } from "../atoms/ReferenceLine";
import { ListRow } from "../molecules/ListRow";
import { Sheet } from "../molecules/Sheet";

interface MonthSheetProps {
  open: boolean;
  /** Jour montré par la page. */
  date: CalendarDate;
  onSelect: (date: CalendarDate) => void;
  onClose: () => void;
}

/** Les dimanches et fêtes d’un mois d’un coup d’œil ; le titre mène aux autres mois. */
export function MonthSheet({ open, date, onSelect, onClose }: MonthSheetProps) {
  const series = useSeries();
  const { revision } = useChurch();
  const [shown, setShown] = useState<Month>(date);
  const [choosing, setChoosing] = useState(false);
  useEffect(() => {
    if (!open) return;
    setShown({ year: date.year, month: date.month });
    setChoosing(false);
  }, [open]);
  const { year, month } = shown;
  const days = useAsync(
    () => (open ? api.month(year, month, series) : Promise.resolve([])),
    [open, year, month, series, revision],
  );
  const walk = (step: -1 | 1) => setShown(plusMonths(shown, choosing ? step * 12 : step));
  const select = (day: CalendarDate) => {
    onClose();
    onSelect(day);
  };
  const isShown = (day: CalendarDate) =>
    day.year === date.year && day.month === date.month && day.day === date.day;
  return (
    <Sheet title="Alahady sy fety" open={open} onClose={onClose}>
      <div className="month-bar">
        <Button variant="ghost" aria-label="Teo aloha" onClick={() => walk(-1)}>
          <Icon name="back" />
        </Button>
        <Button variant="chip" aria-expanded={choosing} onClick={() => setChoosing(!choosing)}>
          {choosing ? year : formatMonth(shown)} <Icon name={choosing ? "up" : "down"} />
        </Button>
        <Button variant="ghost" aria-label="Manaraka" onClick={() => walk(1)}>
          <Icon name="forward" />
        </Button>
      </div>
      {choosing ? (
        <div className="month-grid">
          {MONTHS.map((name, index) => (
            <Button
              key={name}
              variant="chip"
              active={index + 1 === month}
              onClick={() => {
                setShown({ year, month: index + 1 });
                setChoosing(false);
              }}
            >
              {name}
            </Button>
          ))}
        </div>
      ) : (
        <ul key={`${year} ${month}`} className="list month-list reader__page" data-from="fade">
          {(days.data ?? []).map(({ celebration, readings }) => (
            <ListRow
              key={celebration.date.day}
              lead={
                <span className="month-list__day" data-current={isShown(celebration.date)}>
                  {celebration.date.day}
                </span>
              }
              title={celebration.name}
              detail={readings.length > 0 && <ReferenceLine references={readings} />}
              onSelect={() => select(celebration.date)}
            />
          ))}
        </ul>
      )}
      <Button variant="chip" className="button--wide" onClick={() => select(today())}>
        Alahady ho avy
      </Button>
    </Sheet>
  );
}
