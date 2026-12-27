const RAYS = Array.from({ length: 24 }, (_, index) => {
  const angle = (index * Math.PI) / 12;
  const reach = index % 2 ? 41 : 48;
  const at = (radius: number) =>
    `${(Math.cos(angle) * radius).toFixed(1)} ${(Math.sin(angle) * radius).toFixed(1)}`;
  return `M${at(33)}L${at(reach)}`;
}).join("");

const STARS: [number, number, number][] = [
  [-820, -34, 1.6],
  [-716, 8, 1.2],
  [-624, -20, 1.8],
  [-530, 20, 1.2],
  [-236, 14, 1.4],
  [-150, -28, 1.6],
  [-96, 6, 1.2],
  [-64, -40, 2],
  [-34, 22, 1.2],
  [44, -46, 1.4],
  [58, 14, 1.8],
  [124, -30, 1.4],
  [206, 4, 1.8],
  [310, -42, 1.2],
  [402, 16, 1.6],
  [508, -18, 1.2],
];

/** Soleil le jour, croissant et étoiles la nuit : le thème choisit. */
export function Sky({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <g className="art__day">
        <circle className="art__sun" r="25" />
        <path className="art__rays" d={RAYS} />
      </g>
      <g className="art__night">
        <path className="art__sun" d="M8-26A27 27 0 1 0 26 10 22 22 0 0 1 8-26Z" />
        {STARS.map(([left, top, radius]) => (
          <circle key={left} className="art__star" cx={left} cy={top} r={radius} />
        ))}
      </g>
    </g>
  );
}
