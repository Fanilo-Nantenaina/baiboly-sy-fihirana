import { useWords } from "../../application/language/store";
import { useRef, type ReactNode } from "react";
import { useQuietChrome } from "../../application/appearance/chrome";
import { usePinch } from "../../application/gestures/usePinch";
import { useScrollMemory } from "../../application/navigation/useScrollMemory";
import { Button } from "../atoms/Button";
import { Icon } from "../atoms/Icon";
import { Message } from "../atoms/Message";

interface ScreenProps {
  title: string;
  /** Mots manuscrits au-dessus du titre d’une grande page. */
  flourish?: string;
  onBack?: () => void;
  /** Remplace visuellement le titre dans la barre, qui reste lu par TalkBack. */
  headline?: ReactNode;
  /** Le contenu porte déjà ce titre : la barre le montre quand il a défilé. */
  repeated?: boolean;
  /** Le contenu tient lieu de barre : l’accueil. */
  bare?: boolean;
  /** On y lit : les barres s’effacent quand on avance. */
  reading?: boolean;
  actions?: ReactNode;
  toolbar?: ReactNode;
  footer?: ReactNode;
  error?: string;
  /** Le défilement est mémorisé pour chaque clé. */
  scrollKey?: string;
  /** Une lecture ouverte d’ici la recouvre : elle garde sa place pour le retour. */
  covered?: boolean;
  children: ReactNode;
}

export function Screen({
  title,
  flourish,
  onBack,
  headline,
  repeated = false,
  bare = false,
  reading = false,
  actions,
  toolbar,
  footer,
  error,
  scrollKey = "",
  covered = false,
  children,
}: ScreenProps) {
  const words = useWords();
  const content = useRef<HTMLElement>(null);
  const pinched = usePinch(content);
  useScrollMemory(content, scrollKey);
  useQuietChrome(content, reading && !covered);
  return (
    <div
      className="screen"
      data-repeated={repeated}
      data-root={!onBack && !headline}
      data-footed={!!footer}
      hidden={covered}
    >
      {bare ? (
        <h1 className="visually-hidden" tabIndex={-1}>
          {title}
        </h1>
      ) : (
        <header className="screen__bar">
          {onBack && (
            <Button
              variant="ghost"
              className="screen__back"
              aria-label={words.actions.back}
              onClick={onBack}
            >
              <Icon name="back" />
            </Button>
          )}
          <div className={headline ? "visually-hidden" : "screen__heading"}>
            {flourish && !onBack && <span className="flourish">{flourish}</span>}
            <h1 className="screen__title" tabIndex={-1}>
              {title}
            </h1>
          </div>
          {headline}
          {actions}
        </header>
      )}
      {toolbar}
      <main className="screen__content" ref={content}>
        {error && <Message tone="error">{error}</Message>}
        {children}
      </main>
      {footer && <div className="screen__footer">{footer}</div>}
      {pinched !== null && <output className="pinch-bubble">{words.units.percent(pinched)}</output>}
    </div>
  );
}
