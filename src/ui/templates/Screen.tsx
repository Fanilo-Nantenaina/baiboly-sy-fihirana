import type { ReactNode } from "react";
import { Button } from "../atoms/Button";
import { Icon } from "../atoms/Icon";
import { Message } from "../atoms/Message";

interface ScreenProps {
  title: string;
  onBack?: () => void;
  actions?: ReactNode;
  toolbar?: ReactNode;
  error?: string;
  children: ReactNode;
}

export function Screen({ title, onBack, actions, toolbar, error, children }: ScreenProps) {
  return (
    <div className="screen">
      <header className="screen__bar">
        {onBack && (
          <Button variant="ghost" aria-label="Hiverina" onClick={onBack}>
            <Icon name="back" />
          </Button>
        )}
        <h1 className="screen__title">{title}</h1>
        {actions}
      </header>
      {toolbar}
      <main className="screen__content">
        {error && <Message tone="error">{error}</Message>}
        {children}
      </main>
    </div>
  );
}
