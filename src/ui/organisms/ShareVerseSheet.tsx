import { useWords } from "../../application/language/store";
import { useEffect, useRef, useState } from "react";
import { useSettings } from "../../application/settings/store";
import { useSharing } from "../../application/useSharing";
import { drawVerse, IMAGE_SIZE, loadFonts } from "../../application/verseImage/draw";
import { IMAGE_STYLES, imageColors, type ImageStyle } from "../../application/verseImage/styles";
import type { Quote } from "../../domain/types";
import { Button } from "../atoms/Button";
import { Message } from "../atoms/Message";
import { SegmentedControl, segmentsOf } from "../molecules/SegmentedControl";
import { Sheet } from "../molecules/Sheet";

const SIGNATURE = "Baiboly sy Fihirana";

interface ShareVerseSheetProps {
  /** Versets à envoyer ; `null` ferme la feuille. */
  quote: Quote | null;
  onClose: () => void;
}

/** Envoi d’un verset, en image aux couleurs de l’app ou en simple texte. */
export function ShareVerseSheet({ quote, onClose }: ShareVerseSheetProps) {
  const { sharing } = useWords();
  const { palette } = useSettings().settings.appearance;
  const { share, shareImage } = useSharing();
  const canvas = useRef<HTMLCanvasElement>(null);
  const [style, setStyle] = useState<ImageStyle>("color");
  const [drawn, setDrawn] = useState(true);

  useEffect(() => {
    if (!quote) return;
    let active = true;
    const { lines, entry } = quote;
    const verse = { lines, reference: entry.label, signature: SIGNATURE };
    void loadFonts().then(() => {
      if (active && canvas.current) {
        setDrawn(drawVerse(canvas.current, verse, imageColors(palette, style)));
      }
    });
    return () => {
      active = false;
    };
  }, [quote, palette, style]);

  const finish = (action: Promise<unknown>) => void action.then(onClose);
  const title = quote?.entry.label ?? "";
  return (
    <Sheet title={title} open={quote !== null} onClose={onClose}>
      <div className="verse-image" hidden={!drawn}>
        <canvas
          ref={canvas}
          {...IMAGE_SIZE}
          className="verse-image__canvas"
          role="img"
          aria-label={quote?.lines.join(" ")}
        />
        <SegmentedControl
          label={sharing.imageColors}
          segments={segmentsOf(IMAGE_STYLES, sharing.imageStyles)}
          value={style}
          onChange={setStyle}
        />
      </div>
      {!drawn && <Message>{sharing.tooLong}</Message>}
      <div className="verse-image__actions">
        {drawn && (
          <Button
            onClick={() => canvas.current && finish(shareImage(canvas.current, `${title}.png`))}
          >
            {sharing.image}
          </Button>
        )}
        <Button
          variant="chip"
          onClick={() => quote && finish(share(Promise.resolve({ title, text: quote.text })))}
        >
          {sharing.text}
        </Button>
      </div>
    </Sheet>
  );
}
