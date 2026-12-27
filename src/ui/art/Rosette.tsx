const PETAL = "M0 0C-13-14-13-34 0-48 13-34 13-14 0 0Z";
const TURNS = [0, 60, 120, 180, 240, 300];

/** Rosace des boiseries zafimaniry, en filigrane. */
export function Rosette() {
  return (
    <svg className="art rosette" viewBox="-52 -52 104 104" aria-hidden>
      {TURNS.map((turn) => (
        <path key={turn} d={PETAL} transform={`rotate(${turn})`} />
      ))}
      {TURNS.map((turn) => (
        <path
          key={turn}
          d="M0-48A48 48 0 0 1 41.6-24 27.7 27.7 0 0 1 0-48Z"
          transform={`rotate(${turn})`}
        />
      ))}
      <circle r="50" />
    </svg>
  );
}
