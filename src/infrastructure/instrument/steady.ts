/** Un téléphone dit l’heure de son son par à-coups, parfois en reculant : ce qui la suit des yeux tremblerait. */

/** Secondes : au-delà, le son a repris ailleurs, ou personne ne regardait. */
const LOST = 0.4;
/** Secondes pour rattraper l’essentiel d’un écart, sans qu’il se voie. */
const SETTLING = 2;

/** La même heure, qui avance au pas du temps réel et ne recule pas ; `read` et `at` en secondes. */
export function steadied(): (read: number, at: number) => number {
  let ahead = 0;
  let count = 0;
  let seen = 0;
  let shown = 0;
  return (read, at) => {
    const gap = at - seen;
    const error = read - at - ahead;
    seen = at;
    if (!count || gap > LOST || Math.abs(error) > LOST) {
      count = 1;
      ahead = read - at;
      return (shown = read);
    }
    count++;
    ahead += error * Math.max(1 / count, Math.min(1, gap / SETTLING));
    return (shown = Math.max(shown, at + ahead));
  };
}
