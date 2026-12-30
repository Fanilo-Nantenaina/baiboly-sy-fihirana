type Close = () => void;

/** Ce qui recouvre la page : une feuille, un menu, une sélection. */
export class Overlays {
  private open: Close[] = [];

  /** Rend de quoi l’oublier une fois fermée. */
  add(close: Close): Close {
    this.open.push(close);
    return () => {
      this.open = this.open.filter((other) => other !== close);
    };
  }

  /** Vrai si « retour » a servi à fermer celle du dessus. */
  closeLast(): boolean {
    const close = this.open.at(-1);
    close?.();
    return close !== undefined;
  }

  /** Changer de page les laisse toutes derrière soi. */
  closeAll() {
    for (const close of [...this.open].reverse()) close();
  }
}
