import { useWords } from "../../application/language/store";
import { useEffect, useRef, type ReactNode } from "react";
import { useBackGuard } from "../../application/navigation/store";
import { Button } from "../atoms/Button";
import { Icon } from "../atoms/Icon";

interface SheetProps {
  title: string;
  open: boolean;
  onClose: () => void;
  children: ReactNode;
}

export function Sheet({ title, open, onClose, children }: SheetProps) {
  const { actions } = useWords();
  const dialog = useRef<HTMLDialogElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  useBackGuard(open, onClose);
  useEffect(() => {
    if (open) {
      dialog.current?.showModal();
      panel.current?.focus();
    } else dialog.current?.close();
  }, [open]);
  return (
    <dialog
      ref={dialog}
      className="sheet"
      aria-label={title}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => event.target === dialog.current && onClose()}
    >
      <div className="sheet__panel" ref={panel} tabIndex={-1}>
        <header className="sheet__header">
          <h2>{title}</h2>
          <Button variant="ghost" aria-label={actions.close} onClick={onClose}>
            <Icon name="close" />
          </Button>
        </header>
        {children}
      </div>
    </dialog>
  );
}
