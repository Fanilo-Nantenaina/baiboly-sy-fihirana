import { useWords } from "../../application/language/store";
import { Scene } from "../art/Scene";
import { Stroke } from "../art/Stroke";

const NOTE = "M9 18.2a2.8 2.2 0 1 1-1.6-2V5.4L17.6 3v12.4a2.8 2.2 0 1 1-1.6-2V7.6L9 9.2Z";
const SPARK = "M12 3l1.8 7.2L21 12l-7.2 1.8L12 21l-1.8-7.2L3 12l7.2-1.8Z";

/** Ce qui s’envole du livre : dessin, arrivée (en largeurs de livre), inclinaison et taille. */
const FLIGHTS: [string, number, number, number, number][] = [
  [NOTE, -1.18, -0.5, -24, 1],
  [SPARK, -0.74, -1.02, 60, 0.62],
  [NOTE, -0.34, -1.3, 14, 0.78],
  [SPARK, 0.2, -1.14, -40, 0.5],
  [NOTE, 0.66, -1.12, -12, 1.08],
  [SPARK, 1.02, -0.72, 80, 0.7],
  [NOTE, 1.3, -0.16, 22, 0.84],
];

/** Ouverture de l’app : le livre s’éclaire, le jour se lève sur les Hautes Terres, le nom s’écrit. */
export function Overture() {
  const { overture } = useWords();
  return (
    <div className="overture" aria-hidden>
      <div className="overture__ground" />
      <div className="overture__dawn" />
      <div className="overture__rays" />
      <div className="overture__earth" />
      <Scene />
      <div className="overture__flights">
        {FLIGHTS.map(([path, x, y, turn, size], rank) => (
          <svg
            key={x}
            viewBox="0 0 24 24"
            style={
              {
                "--x": x,
                "--y": y,
                "--turn": `${turn}deg`,
                "--size": size,
                "--rank": rank,
              } as React.CSSProperties
            }
          >
            <path d={path} />
          </svg>
        ))}
      </div>
      <div className="overture__words">
        <span className="overture__name">Baiboly sy Fihirana</span>
        <Stroke shape="brush" />
        <span className="overture__verse">{overture}</span>
      </div>
    </div>
  );
}
