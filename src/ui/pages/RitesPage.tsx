import { useWords } from "../../application/language/store";
import { useChurch } from "../../application/church/store";
import { useNavigation } from "../../application/navigation/store";
import { useKept } from "../../application/useKept";
import { riteGroupsOf } from "../../domain/rites";
import { FilterStrip } from "../molecules/FilterStrip";
import { ListRow } from "../molecules/ListRow";
import { Screen } from "../templates/Screen";

/** Les cérémonies de l’Église, rangées comme dans son livre. */
export function RitesPage() {
  const { pages } = useWords();
  const { go, up } = useNavigation();
  const { profile } = useChurch();
  const [kept, keep] = useKept<string | null>(`rites.${profile.id}`, null);
  const groups = riteGroupsOf(profile.rites ?? []);
  const shown = groups.find(({ title }) => title === kept) ?? groups.at(0);
  const group = shown?.title ?? "";
  return (
    <Screen
      title={pages.rites}
      onBack={up}
      scrollKey={`rites ${group}`}
      toolbar={
        <FilterStrip
          label={pages.rites}
          options={groups.map(({ title }) => ({ value: title, content: title }))}
          value={group}
          onChange={keep}
        />
      }
    >
      <ul key={group} className="list rites">
        {shown?.rites.map(({ id, title }) => (
          <ListRow
            key={id}
            title={title}
            onSelect={() => go({ tab: "menu", page: "rites", rite: id })}
          />
        ))}
      </ul>
    </Screen>
  );
}
