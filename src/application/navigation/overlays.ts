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

  /**
   * Vrai si « retour » a servi à fermer celle du dessus. Elle s’oublie aussitôt : sur un appareil lent,
   * un second « retour » arrive avant que la page se redessine sans elle.
   */
  closeLast(): boolean {
    const close = this.open.pop();
    close?.();
    return close !== undefined;
  }

  /** Changer de page les laisse toutes derrière soi. */
  closeAll() {
    while (this.closeLast());
  }
}
