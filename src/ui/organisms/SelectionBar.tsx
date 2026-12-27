import { useState } from "react";
import type { Selection } from "../../application/useSelection";
import { useSharing } from "../../application/useSharing";
import { useShelf } from "../../application/shelf/store";
import type { Quote } from "../../domain/types";
import { api } from "../../infrastructure/api";
import { Button } from "../atoms/Button";
import { Icon } from "../atoms/Icon";
import { AnnotationSheet } from "./AnnotationSheet";
import { ShareVerseSheet } from "./ShareVerseSheet";

export function SelectionBar({ selection }: { selection: Selection }) {
  const { copy } = useSharing();
  const [shared, setShared] = useState<Quote | null>(null);
  const { toggleFavorite } = useShelf();
  const { verses, open, annotate, close } = selection.annotating;
  const count = selection.verses.length;
  const quote = () => api.quoteVerses(selection.verses);
  const shareable = () => quote().then(({ entry, text }) => ({ title: entry.label, text }));
  const finish = (action: Promise<unknown>) => action.then(selection.clear);
  return (
    <>
      <div className="selection-bar" data-visible={count > 0} inert={count === 0}>
        <Button variant="ghost" aria-label="Esorina ny fifidianana" onClick={selection.clear}>
          <Icon name="close" />
        </Button>
        <span className="selection-bar__count" role="status">
          {count > 0 && `${count} andininy`}
        </span>
        <Button
          variant="ghost"
          aria-label="Marika sy naoty"
          onClick={() => annotate(selection.verses)}
        >
          <Icon name="marker" />
        </Button>
        <Button
          variant="ghost"
          aria-label="Ampiana amin’ny ankafiziko"
          onClick={() => finish(quote().then(({ entry }) => toggleFavorite(entry)))}
        >
          <Icon name="heart" />
        </Button>
        <Button variant="ghost" aria-label="Adikaina" onClick={() => finish(copy(shareable()))}>
          <Icon name="copy" />
        </Button>
        <Button
          variant="ghost"
          aria-label="Zaraina"
          onClick={() => void quote().then(setShared).catch(console.error)}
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
