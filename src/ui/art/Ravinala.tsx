const LEAF = "M0 0C-1.6-14-1.4-24-.6-34-6-44-6.5-58 0-72 6.5-58 6-44 .6-34 1.4-24 1.6-14 0 0Z";
const TRUNK = "M-2.5 14C-1.5 4-1.5-6 0-14 1.5-6 1.5 4 2.5 14Z";
const ANGLES = [-78, -62, -46, -30, -15, 0, 15, 30, 46, 62, 78];

interface RavinalaProps {
  x: number;
  y: number;
  size?: number;
}

/** L’arbre du voyageur, en éventail ; son pied est posé en (x, y). */
export function Ravinala({ x, y, size = 1 }: RavinalaProps) {
  return (
    <g transform={`translate(${x} ${y}) scale(${size})`}>
      <g className="art__tree" transform="translate(0 -14)">
        <path className="art__trunk" d={TRUNK} />
        <g className="art__fan" transform="translate(0 -10)">
          {ANGLES.map((angle, index) => (
            <path
              key={angle}
              className={index % 2 ? "art__leaf art__leaf--deep" : "art__leaf"}
              d={LEAF}
              transform={`rotate(${angle}) scale(${1 - Math.abs(angle) / 420})`}
            />
          ))}
        </g>
      </g>
    </g>
  );
}
