import { useAnnotations } from "../../application/annotations/store";
import { formatDate } from "../../application/calendar";
import { useChurch } from "../../application/church/store";
import { useSeries } from "../../application/church/useSeries";
import { useNavigation } from "../../application/navigation/store";
import { readingOf } from "../../application/plan/model";
import { usePlan } from "../../application/plan/store";
import { UNKNOWN_SERIES } from "../../application/settings/model";
import { useShelf } from "../../application/shelf/store";
import { useAsync } from "../../application/useAsync";
import { useToday } from "../../application/useNow";
import { knownReadings } from "../../domain/sunday";
import { api } from "../../infrastructure/api";
import { Button } from "../atoms/Button";
import { Heading } from "../atoms/Heading";
import { Icon } from "../atoms/Icon";
import { Message } from "../atoms/Message";
import { ListRow } from "../molecules/ListRow";
import { PlanCard } from "../molecules/PlanCard";
import { SearchBar } from "../molecules/SearchBar";
import { SettingsButton } from "../molecules/SettingsButton";
import { EntryList } from "../organisms/EntryList";
import { FavoriteList } from "../organisms/FavoriteList";
import { MomentHymns } from "../organisms/MomentHymns";
import { Screen } from "../templates/Screen";

export function HomePage() {
  const { go, open, show } = useNavigation();
  const { favorites, history, collections, clearHistory } = useShelf();
  const { verses: annotated } = useAnnotations();
  const noteCount = annotated.filter(({ note }) => note).length;
  const series = useSeries();
  const { revision } = useChurch();
  const setting = series ?? UNKNOWN_SERIES;
  const day = useToday();
  const sunday = useAsync(() => api.sunday(day, "forward", setting), [day, setting, revision]);
  const celebration = sunday.data?.celebration;
  const readings = sunday.data ? knownReadings(sunday.data, series !== null) : [];
  const references = readings.map(({ reference }) => reference).join(" · ");
  const { plan } = usePlan();
  const isNew = favorites.length + history.length + collections.length === 0;
  return (
    <Screen
      title="Baiboly sy Fihirana"
      actions={<SettingsButton />}
      toolbar={
        <div className="toolbar">
          <SearchBar value="" onSubmit={open} />
        </div>
      }
      scrollKey="home"
    >
      {isNew && (
        <Message>
          Soraty ny laharan’ny hira (452) na ny hira rehetra eo amin’ny solaitrabe (452 37 210),
          andinin-teny iray na maromaro (Jao 3:16 ; Sal 23), na teny hotadiavina.
        </Message>
      )}
      {celebration && (
        <button type="button" className="sunday-card" onClick={() => show("sunday")}>
          <Icon name="calendar" />
          <span>
            <strong>{celebration.name}</strong>
            <span className="sunday-card__date">{formatDate(celebration.date)}</span>
            {references && <span className="sunday-card__readings">{references}</span>}
          </span>
        </button>
      )}
      <MomentHymns onOpen={open} />
      {plan && plan.current !== null && (
        <PlanCard plan={plan} onOpen={() => go(readingOf(plan.steps[plan.current ?? 0]))} />
      )}
      <FavoriteList
        title="Ankafiziko"
        entries={favorites}
        onOpen={(position) => open(favorites[position].query, { entries: favorites, position })}
      />
      {collections.length > 0 && (
        <section className="home-section">
          <Heading level={3}>Lisitra</Heading>
          <ul className="list">
            {collections.map(({ id, name, entries }) => (
              <ListRow
                key={id}
                lead={<Icon name="list" />}
                title={name}
                detail={entries.map((entry) => entry.label).join(" · ")}
                onSelect={() => go({ tab: "ask", collection: id })}
              />
            ))}
          </ul>
        </section>
      )}
      {annotated.length > 0 && (
        <section className="home-section">
          <Heading level={3}>Marika sy naoty</Heading>
          <ul className="list">
            <ListRow
              lead={<Icon name="marker" />}
              title={`${annotated.length} andininy voamarika`}
              detail={noteCount > 0 && `${noteCount} misy naoty`}
              onSelect={() => go({ tab: "ask", annotations: true })}
            />
          </ul>
        </section>
      )}
      <EntryList
        title="Vao novakina"
        entries={history}
        preview={8}
        onOpen={(position) => open(history[position].query)}
        action={
          <Button variant="ghost" onClick={clearHistory}>
            Fafao
          </Button>
        }
      />
    </Screen>
  );
}
