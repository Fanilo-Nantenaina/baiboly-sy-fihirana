import { useEffect, useState } from "react";
import { startPages, type StartPage, type Told } from "../../domain/start";
import { isRecord, isText } from "../../domain/shape";
import { readStored, writeIfPossible } from "../../infrastructure/storage";
import { APP_VERSION } from "../../infrastructure/updates";
import { useWords } from "../language/store";
import { HOME, sameLocation } from "../navigation/model";
import { useNavigationState } from "../navigation/store";
import { DEFAULT_SETTINGS } from "../settings/model";
import { useSettings } from "../settings/store";
import { useUpdates } from "../updates/store";

const KEY = "baiboly.start";
/** Seule trace laissée par les versions d’avant la 0.8.0. */
const FORMER_VERSION = "baiboly.kept.version";

const toldHere = (church: string): Told =>
  readStored<Told>(KEY, isRecord) ?? {
    version: readStored<string>(FORMER_VERSION, isText) ?? undefined,
    church: church !== DEFAULT_SETTINGS.profile,
  };

const isTyping = () => document.activeElement?.matches("input, textarea") ?? false;

/** Ce que l’app dit en s’ouvrant : l’Église à choisir, les nouveautés, la mise à jour à faire. */
export function useStart(ready: boolean) {
  const { settings } = useSettings();
  const { current: place } = useNavigationState();
  const { news } = useWords();
  const update = useUpdates().release?.version;
  const [told, setTold] = useState(() => toldHere(settings.profile));
  const [{ pages, since }, say] = useState<{ pages: StartPage[]; since?: string }>({ pages: [] });
  const [open, setOpen] = useState(false);
  const [current, show] = useState(0);
  const [settled, setSettled] = useState(false);

  useEffect(() => {
    if (!ready) return;
    setSettled(true);
    const next = startPages(told, news[0].version, update);
    /* Trouvée plus tard, une mise à jour n’interrompt personne : l’accueil l’annonce aussi. */
    const interrupts = settled && !open && (!sameLocation(place, HOME) || isTyping());
    if (next.length === 0 || interrupts) return;
    if (!open) show(0);
    say({ pages: next, since: told.version });
    setOpen(true);
  }, [ready, update]);

  const close = () => {
    const known = { version: APP_VERSION, church: true, update: update ?? told.update };
    writeIfPossible(KEY, known);
    setTold(known);
    setOpen(false);
  };
  const next = () => (current < pages.length - 1 ? show(current + 1) : close());

  return { pages, open, current, show, next, close, since };
}
