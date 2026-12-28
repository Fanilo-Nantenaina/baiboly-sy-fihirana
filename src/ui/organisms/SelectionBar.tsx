import { useWords } from "../../application/language/store";
import { useState } from "react";
import { quote } from "../../application/content/texts";
import type { Selection } from "../../application/useSelection";
import { useSharing } from "../../application/useSharing";
import { useShelf } from "../../application/shelf/store";
import type { Quote } from "../../domain/types";
import { Button } from "../atoms/Button";
import { Icon } from "../atoms/Icon";
import { AnnotationSheet } from "./AnnotationSheet";
import { ShareVerseSheet } from "./ShareVerseSheet";

export function SelectionBar({ selection }: { selection: Selection }) {
  const { reader, bible, pages, actions } = useWords();
  const { copy } = useSharing();
  const [shared, setShared] = useState<Quote | null>(null);
  const { toggleFavorite } = useShelf();
  const { verses, open, annotate, close } = selection.annotating;
  const count = selection.verses.length;
  const quoted = () => quote(selection.verses);
  const shareable = () => quoted().then(({ entry, text }) => ({ title: entry.label, text }));
  const finish = (action: Promise<unknown>) => action.then(selection.clear);
  return (
    <>
      <div className="selection-bar" data-visible={count > 0} inert={count === 0}>
        <Button variant="ghost" aria-label={reader.unselect} onClick={selection.clear}>
          <Icon name="close" />
        </Button>
        <span className="selection-bar__count" role="status">
          {count > 0 && bible.verses(count)}
        </span>
        <Button
          variant="ghost"
          aria-label={pages.annotations}
          onClick={() => annotate(selection.verses)}
        >
          <Icon name="marker" />
        </Button>
        <Button
          variant="ghost"
          aria-label={reader.addToFavorites}
          onClick={() => finish(quoted().then(({ entry }) => toggleFavorite(entry)))}
        >
          <Icon name="heart" />
        </Button>
        <Button variant="ghost" aria-label={actions.copy} onClick={() => finish(copy(shareable()))}>
          <Icon name="copy" />
        </Button>
        <Button
          variant="ghost"
          aria-label={actions.share}
          onClick={() => void quoted().then(setShared)}
        >
          <Icon name="share" />
        </Button>
      </div>
      <ShareVerseSheet
        quote={shared}
        onClose={() => {
          setShared(null);
          selection.clear();
        }}
      />
      <AnnotationSheet
        verses={verses}
        open={open}
        onClose={() => {
          close();
          selection.clear();
        }}
      />
    </>
  );
}
