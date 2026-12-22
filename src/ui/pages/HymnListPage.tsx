import { useMemo, useState } from "react";
import { useNavigation } from "../../application/navigation/store";
import { useAsync } from "../../application/useAsync";
import { api } from "../../infrastructure/api";
import { TextInput } from "../atoms/TextInput";
import { ListRow } from "../molecules/ListRow";
import { Screen } from "../templates/Screen";

export function HymnListPage({ hymnal, name }: { hymnal: string; name: string }) {
  const { go, up } = useNavigation();
  const [filter, setFilter] = useState("");
  const index = useAsync(() => api.hymnIndex(hymnal), [hymnal]);
  const visible = useMemo(() => {
    const term = filter.trim().toLowerCase();
    if (!term) return index.data ?? [];
    return (index.data ?? []).filter(
      (h) => String(h.number).startsWith(term) || h.first_line.toLowerCase().includes(term),
    );
  }, [index.data, filter]);
  return (
    <Screen
      title={name}
      onBack={up}
      toolbar={
        <div className="toolbar">
          <TextInput
            type="search"
            inputMode="search"
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
            placeholder="Laharana na teny"
            aria-label="Sivano ny hira"
          />
        </div>
      }
      error={index.error}
    >
      <ul className="list">
        {visible.map((h) => (
          <ListRow
            key={h.number}
            lead={h.number}
            title={h.first_line}
            onSelect={() => go({ tab: "hymns", hymnal, query: `${hymnal} ${h.number}` })}
          />
        ))}
      </ul>
    </Screen>
  );
}
