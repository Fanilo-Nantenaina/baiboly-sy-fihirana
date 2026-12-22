import { useLayoutEffect, useRef, type ReactNode } from "react";
import { Button } from "../atoms/Button";
import { Icon } from "../atoms/Icon";
import { Message } from "../atoms/Message";

interface ScreenProps {
  title: string;
  onBack?: () => void;
  /** Remplace visuellement le titre dans la barre, qui reste lu par TalkBack. */
  headline?: ReactNode;
  actions?: ReactNode;
  toolbar?: ReactNode;
  footer?: ReactNode;
  error?: string;
  /** Le défilement est mémorisé pour chaque clé. */
  scrollKey?: string;
  children: ReactNode;
}

export function Screen({
  title,
  onBack,
  headline,
  actions,
  toolbar,
  footer,
  error,
  scrollKey = "",
  children,
}: ScreenProps) {
  const content = useRef<HTMLElement>(null);
  const positions = useRef(new Map<string, number>());
  useLayoutEffect(() => {
    const element = content.current;
    if (!element) return;
    element.scrollTo({ top: positions.current.get(scrollKey) ?? 0, behavior: "instant" });
    const remember = () => positions.current.set(scrollKey, element.scrollTop);
    element.addEventListener("scroll", remember, { passive: true });
    return () => element.removeEventListener("scroll", remember);
  }, [scrollKey]);
  return (
    <div className="screen">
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
    </div>
  );
}
