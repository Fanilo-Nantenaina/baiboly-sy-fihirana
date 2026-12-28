import { useWords } from "../../application/language/store";
import { useMemo, useState } from "react";
import { useNavigation } from "../../application/navigation/store";
import { useHymnIndex } from "../../application/content/texts";
import type { Hymnal } from "../../domain/types";
import { TextInput } from "../atoms/TextInput";
import { HymnIndex } from "../organisms/HymnIndex";
import { Screen } from "../templates/Screen";

export function HymnListPage({ hymnal: { id, name, paged } }: { hymnal: Hymnal }) {
  const { hymns } = useWords();
  const { go, up } = useNavigation();
  const [filter, setFilter] = useState("");
  const index = useHymnIndex(id);
  const visible = useMemo(() => {
    const term = filter.trim().toLowerCase();
    if (!term) return index.data ?? [];
    return (index.data ?? []).filter(
      (h) => h.mark.startsWith(term) || h.first_line.toLowerCase().includes(term),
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
            placeholder={hymns.placeholder}
            aria-label={hymns.filter}
          />
        </div>
      }
      error={index.error}
    >
      <HymnIndex
        hymns={visible}
        sectioned={!paged}
        onSelect={(mark) => go({ tab: "hymns", hymnal: id, query: `${id} ${mark}` })}
      />
    </Screen>
  );
}
