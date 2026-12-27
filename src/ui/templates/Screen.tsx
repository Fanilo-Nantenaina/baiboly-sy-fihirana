import { useLayoutEffect, useRef, type ReactNode } from "react";
import { usePinch } from "../../application/gestures/usePinch";
import { percent } from "../../domain/percent";
import { Button } from "../atoms/Button";
import { Icon } from "../atoms/Icon";
import { Message } from "../atoms/Message";

interface ScreenProps {
  title: string;
  onBack?: () => void;
  /** Remplace visuellement le titre dans la barre, qui reste lu par TalkBack. */
  headline?: ReactNode;
  /** Le contenu porte déjà ce titre : la barre le montre quand il a défilé. */
  repeated?: boolean;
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
  onBack,
  headline,
  repeated = false,
  actions,
  toolbar,
  footer,
  error,
  scrollKey = "",
  covered = false,
  children,
}: ScreenProps) {
  const content = useRef<HTMLElement>(null);
  const positions = useRef(new Map<string, number>());
  const pinched = usePinch(content);
  useLayoutEffect(() => {
    const element = content.current;
    if (!element) return;
    element.scrollTo({ top: positions.current.get(scrollKey) ?? 0, behavior: "instant" });
    const remember = () => positions.current.set(scrollKey, element.scrollTop);
    element.addEventListener("scroll", remember, { passive: true });
    return () => element.removeEventListener("scroll", remember);
  }, [scrollKey]);
  return (
    <div className={repeated ? "screen screen--repeated" : "screen"} hidden={covered}>
      <header className="screen__bar">
        {onBack && (
          <Button variant="ghost" aria-label="Hiverina" onClick={onBack}>
            <Icon name="back" />
          </Button>
        )}
        <h1 className={headline ? "visually-hidden" : "screen__title"}>{title}</h1>
        {headline}
        {actions}
      </header>
      {toolbar}
      <main className="screen__content" ref={content}>
        {error && <Message tone="error">{error}</Message>}
        {children}
      </main>
      {footer}
      {pinched !== null && <output className="pinch-bubble">{percent(pinched)}</output>}
    </div>
  );
}
