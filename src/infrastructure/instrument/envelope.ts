/** La force d’une note, de son attaque à son extinction. */
export interface Shape {
  /** Secondes, sur l’horloge du contexte. */
  start: number;
  end: number;
  /** Sa force, du début à la fin, à intervalles égaux ; une seule tient toute la note. */
  levels: number[];
  attack: number;
  release: number;
}

const ALMOST_SILENT = 0.001;

export function envelopeOf(context: BaseAudioContext, shape: Shape): GainNode {
  const { start, levels, attack, release } = shape;
  const end = Math.max(shape.end, start + attack);
  const [begun, ...rest] = levels.map((level) => Math.max(level, ALMOST_SILENT));
  const later = rest.length ? rest : [begun];
  const envelope = new GainNode(context, { gain: 0 });
  envelope.gain.setValueAtTime(0, start);
  envelope.gain.linearRampToValueAtTime(begun, start + attack);
  later.forEach((level, rank) => {
    const share = (rank + 1) / later.length;
    envelope.gain.exponentialRampToValueAtTime(
      level,
      start + attack + (end - start - attack) * share,
    );
  });
  envelope.gain.linearRampToValueAtTime(0, end + release);
  return envelope;
}
