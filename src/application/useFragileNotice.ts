import { useEffect } from "react";
import { installation } from "../infrastructure/installation";
import { useAnnotations } from "./annotations/store";
import { useWords } from "./language/store";
import { useShelf } from "./shelf/store";
import { useToast } from "./toast";
import { useKept } from "./useKept";

/** Dit une fois, dès qu’il y a quelque chose à perdre, qu’il vaut mieux le sauvegarder. */
export function useFragileNotice() {
  const { backup } = useWords();
  const { favorites, collections } = useShelf();
  const { verses } = useAnnotations();
  const [told, setTold] = useKept("fragile.told", false);
  const notify = useToast();
  const isAtRisk = favorites.length + collections.length + verses.length > 0;
  useEffect(() => {
    if (!isAtRisk || told || !installation.isFragile()) return;
    notify(backup.fragile);
    setTold(true);
  }, [isAtRisk]);
}
