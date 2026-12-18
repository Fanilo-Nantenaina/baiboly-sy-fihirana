import { useMemo, useState } from "react";
import { useAsync } from "../../application/useAsync";
import { api } from "../../infrastructure/api";
import { Button } from "../atoms/Button";
import { TextInput } from "../atoms/TextInput";
import { ListRow } from "../molecules/ListRow";
import { HymnView } from "../organisms/HymnView";
import { Screen } from "../templates/Screen";
import { SettingsButton } from "../molecules/SettingsButton";

function HymnReader({ hymnal, number }: { hymnal: string; number: number }) {
  const hymn = useAsync(() => api.hymn(hymnal, number), [hymnal, number]);
  return hymn.data ? <HymnView hymn={hymn.data} /> : null;
}

export function HymnsPage() {
  const hymnals = useAsync(api.hymnals, []);
  const [hymnal, setHymnal] = useState("ffpm");
  const [filter, setFilter] = useState("");
  const [number, setNumber] = useState<number | null>(null);
  const index = useAsync(() => api.hymnIndex(hymnal), [hymnal]);
  const visible = useMemo(() => {
    const term = filter.trim().toLowerCase();
    if (!term) return index.data ?? [];
    return (index.data ?? []).filter(
      (h) => String(h.number).startsWith(term) || h.first_line.toLowerCase().includes(term),
    );
  }, [index.data, filter]);
  const name = hymnals.data?.find(([id]) => id === hymnal)?.[1] ?? "Fihirana";
  const toolbar = number === null && (
    <div className="toolbar">
      <div className="option-group__options">
        {hymnals.data?.map(([id, label]) => (
          <Button key={id} variant="chip" active={id === hymnal} onClick={() => setHymnal(id)}>
            {label}
          </Button>
        ))}
      </div>
      <TextInput
        inputMode="search"
        value={filter}
        onChange={(event) => setFilter(event.target.value)}
        placeholder="Laharana na teny"
        aria-label="Sivano ny hira"
      />
    </div>
  );
  return (
    <Screen
      title={name}
      onBack={number !== null ? () => setNumber(null) : undefined}
      actions={<SettingsButton />}
      toolbar={toolbar}
      error={hymnals.error ?? index.error}
    >
      {number === null ? (
        <ul className="list">
          {visible.map((h) => (
            <ListRow
              key={h.number}
              lead={h.number}
              title={h.first_line}
              onSelect={() => setNumber(h.number)}
            />
          ))}
        </ul>
      ) : (
        <HymnReader hymnal={hymnal} number={number} />
      )}
    </Screen>
  );
}
