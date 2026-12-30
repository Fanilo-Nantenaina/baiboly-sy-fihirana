import { useWords } from "../../application/language/store";
import { useEffect, useRef } from "react";
import { useBackGuard, useNavigation } from "../../application/navigation/store";
import { useMenu } from "../../application/navigation/useMenu";
import { MenuTile } from "../molecules/MenuTile";

interface MenuPanelProps {
  open: boolean;
  onClose: () => void;
}

/** Tout ce qui n’a pas son onglet, déplié depuis la barre par-dessus la page. */
export function MenuPanel({ open, onClose }: MenuPanelProps) {
  const { dock } = useWords();
  const { go } = useNavigation();
  const items = useMenu();
  const panel = useRef<HTMLDivElement>(null);
  useBackGuard(open, onClose);
  useEffect(() => {
    if (!open) return;
    const opener = document.activeElement;
    panel.current?.focus({ preventScroll: true });
    return () => {
      const { activeElement: held } = document;
      const isInside = held === document.body || panel.current?.contains(held);
      if (isInside && opener instanceof HTMLElement) opener.focus({ preventScroll: true });
    };
  }, [open]);
  return (
    <div className="menu" data-open={open} inert={!open}>
      <div className="menu__veil" onClick={onClose} />
      <div
        ref={panel}
        className="menu__panel"
        role="dialog"
        aria-label={dock.all}
        tabIndex={-1}
        onKeyDown={({ key }) => key === "Escape" && onClose()}
      >
        {items.map((item, rank) => (
          <MenuTile
            key={item.to.rite ?? item.id}
            item={item}
            rank={rank}
            onSelect={() => {
              onClose();
              go(item.to);
            }}
          />
        ))}
      </div>
    </div>
  );
}
