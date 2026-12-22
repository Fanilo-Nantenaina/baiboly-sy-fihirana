import { useState } from "react";
import { useNavigation, useTabLocation } from "../../application/navigation/store";
import { useShelf } from "../../application/shelf/store";
import { useAsync } from "../../application/useAsync";
import { hymnRefOf } from "../../domain/hymnEntry";
import { api } from "../../infrastructure/api";
import { Icon } from "../atoms/Icon";
import { ListRow } from "../molecules/ListRow";
import { RecentChips } from "../molecules/RecentChips";
import { SearchBar } from "../molecules/SearchBar";
import { SegmentedControl } from "../molecules/SegmentedControl";
import { SettingsButton } from "../molecules/SettingsButton";
import { FavoriteList } from "../organisms/FavoriteList";
import { HymnPad } from "../organisms/HymnPad";
import { Screen } from "../templates/Screen";
import { HymnListPage } from "./HymnListPage";
import { ReaderPage } from "./ReaderPage";

const RECENT = 5;

export function HymnsPage() {
  const location = useTabLocation("hymns");
  const { go } = useNavigation();
  const { favorites, history } = useShelf();
  const { data: hymnals = [], error } = useAsync(api.hymnals, []);
  const [chosen, setChosen] = useState<string>();
  const { query } = location;
  if (query !== undefined) return <ReaderPage location={{ ...location, query }} />;
  const listed = hymnals.find(({ id }) => id === location.hymnal);
  if (listed) return <HymnListPage hymnal={listed.id} name={listed.name} />;

  const hymnal = hymnals.find(({ id }) => id === chosen) ?? hymnals[0];
  const liked = favorites.filter(hymnRefOf);
  const recent = history.flatMap((entry) => {
    const ref = hymnRefOf(entry);
    return ref && ref.hymnal === hymnal?.id ? [{ entry, label: String(ref.number) }] : [];
  });
  const read = (input: string) => input && go({ tab: "hymns", query: input });
  return (
    <Screen
      title="Fihirana"
      actions={<SettingsButton />}
      toolbar={
        <div className="toolbar">
          <SearchBar value="" placeholder="Laharana na teny ao amin’ny hira" onSubmit={read} />
        </div>
      }
      error={error}
      scrollKey="hymnals"
    >
      {hymnal && (
        <>
          <SegmentedControl
            label="Fihirana"
            segments={hymnals.map(({ id, name }) => ({
              value: id,
              label: name.replace("Fihirana ", ""),
            }))}
            value={hymnal.id}
            onChange={setChosen}
          />
          <HymnPad hymnal={hymnal} onOpen={read} />
          <RecentChips
            caption="Nohiraina farany"
            empty="Mbola tsy nisy nohirainao"
            items={recent.slice(0, RECENT)}
            onOpen={(entry) => read(entry.query)}
          />
          <ul className="list">
            <ListRow
              lead={<Icon name="list" />}
              title="Lisitra feno"
              detail={hymnal.name}
              onSelect={() => go({ tab: "hymns", hymnal: hymnal.id })}
            />
          </ul>
        </>
      )}
      <FavoriteList
        title="Hira tiako"
        entries={liked}
        onOpen={(position) =>
          go({
            tab: "hymns",
            query: liked[position].query,
            sequence: { entries: liked, position },
          })
        }
      />
    </Screen>
  );
}
