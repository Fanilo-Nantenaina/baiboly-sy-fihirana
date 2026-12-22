import { useMemo, useState } from "react";
import { useNavigation } from "../../application/navigation/store";
import { useAsync } from "../../application/useAsync";
import { api } from "../../infrastructure/api";
import { TextInput } from "../atoms/TextInput";
import { HymnIndex } from "../organisms/HymnIndex";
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
      <HymnIndex
        hymns={visible}
        onSelect={(number) => go({ tab: "hymns", hymnal, query: `${hymnal} ${number}` })}
      />
    </Screen>
  );
}
