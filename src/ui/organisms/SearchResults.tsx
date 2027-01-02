import { useWords } from "../../application/language/store";
import { useHits, useResultsPlace, type Kind } from "../../application/content/results";
import { bookOf, sectionsOf } from "../../domain/hits";
import type { Hit, HitGroup, SearchResults as Results } from "../../domain/types";
import { Heading } from "../atoms/Heading";
import { Message } from "../atoms/Message";
import { Onward } from "../atoms/Onward";
import { ListRow } from "../molecules/ListRow";
import { MissingTexts } from "../molecules/MissingTexts";
import { SegmentedControl } from "../molecules/SegmentedControl";

const ALL = "all";
const GROUPS: Kind[] = ["hymns", "prayers", "verses"];
const PREVIEW = 10;

function Snippet({ text }: { text: string }) {
  return text
    .split(/(\u0002[^\u0003]*\u0003)/)
    .map((part, index) =>
      part.startsWith("\u0002") ? <mark key={index}>{part.slice(1, -1)}</mark> : part,
    );
}

interface HitListProps {
  kind: Kind;
  hits: Hit[];
  onOpen: (query: string) => void;
}

function HitList({ kind, hits, onOpen }: HitListProps) {
  const { search } = useWords();
  const titleOf = {
    hymns: ({ opening }: Hit) => (opening ? search.opening : search.within),
    prayers: () => "",
    verses: bookOf,
  }[kind];
  return sectionsOf(hits, titleOf).map(({ title, hits: members }) => (
    <section key={members[0].target}>
      {title && <h4 className="summary">{title}</h4>}
      <ul className="list">
        {members.map((hit) => (
          <ListRow
            key={hit.target}
            title={hit.label}
            detail={<Snippet text={hit.snippet} />}
            onSelect={() => onOpen(hit.target)}
          />
        ))}
      </ul>
    </section>
  ));
}

interface GroupProps {
  kind: Kind;
  group: HitGroup;
  onOpen: (query: string) => void;
}

function Preview({ kind, group, onOpen }: GroupProps) {
  const { search } = useWords();
  const hits = group.hits.slice(0, PREVIEW);
  return (
    <section>
      <Heading level={3} subtitle={search.shown(hits.length, group.total)}>
        {search.groups[kind]}
      </Heading>
      <HitList kind={kind} hits={hits} onOpen={onOpen} />
    </section>
  );
}

interface WholeProps extends GroupProps {
  query: string;
  reached: number;
  onReach: (count: number) => void;
}

function Whole({ query, kind, group, reached, onReach, onOpen }: WholeProps) {
  const { search } = useWords();
  const hits = useHits(query, kind, group, reached);
  return (
    <section>
      <Heading level={3} subtitle={search.total(group.total)}>
        {search.groups[kind]}
      </Heading>
      <HitList kind={kind} hits={hits} onOpen={onOpen} />
      {hits.length < group.total && (
        <Onward key={hits.length} onNear={() => onReach(hits.length + 1)} />
      )}
    </section>
  );
}

interface SearchResultsProps {
  query: string;
  /** Distingue cette page de résultats des autres, pour y retrouver sa place. */
  page: string;
  results: Results;
  onOpen: (query: string) => void;
}

export function SearchResults({ query, page, results, onOpen }: SearchResultsProps) {
  const { search, actions } = useWords();
  const { filter, reached, choose, reach } = useResultsPlace(page);
  const total = GROUPS.reduce((sum, kind) => sum + results[kind].total, 0);
  if (total === 0)
    return (
      <>
        <MissingTexts />
        <Message>{search.nothing}</Message>
      </>
    );
  const found = GROUPS.filter((kind) => results[kind].total > 0);
  const chosen = found.length > 1 ? found.find((kind) => kind === filter) : found[0];
  const segments = [
    { value: ALL, label: `${search.all} (${total})` },
    ...found.map((kind) => ({
      value: kind as string,
      label: `${search.groups[kind]} (${results[kind].total})`,
    })),
  ];
  return (
    <div className="results">
      <MissingTexts />
      {found.length > 1 && (
        <SegmentedControl
          label={actions.filter}
          segments={segments}
          value={chosen ?? ALL}
          onChange={choose}
        />
      )}
      {chosen ? (
        <Whole
          key={chosen}
          query={query}
          kind={chosen}
          group={results[chosen]}
          reached={reached}
          onReach={reach}
          onOpen={onOpen}
        />
      ) : (
        found.map((kind) => (
          <Preview key={kind} kind={kind} group={results[kind]} onOpen={onOpen} />
        ))
      )}
    </div>
  );
}
