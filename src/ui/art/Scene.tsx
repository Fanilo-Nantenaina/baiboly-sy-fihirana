import { Landscape } from "./Landscape";

/** Le paysage au pied d’une page : il garde son échelle, et ses collines vont d’un bord à l’autre de l’écran. */
export function Scene() {
  return (
    <div className="scene">
      <Landscape />
    </div>
  );
}
