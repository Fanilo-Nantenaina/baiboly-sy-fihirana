import { tokensOf, type Token } from "../../domain/solfa/pulse";

const octaveSign = (octave: number) => (octave > 0 ? "'" : ",").repeat(Math.abs(octave));

function Sign({ token }: { token: Token }) {
  switch (token.kind) {
    case "note":
      return (
        <>
          {token.name}
          {token.octave !== 0 && <small>{octaveSign(token.octave)}</small>}
        </>
      );
    case "hold":
      return <i>–</i>;
    case "split":
      return <i>{token.text}</i>;
    case "aside":
      return <sup>{token.text}</sup>;
  }
}

/** Ce que chante une voix pendant un temps ; les notes liées sont soulignées ensemble. */
export function PulseText({ pulse }: { pulse: string }) {
  const runs: Token[][] = [];
  for (const token of tokensOf(pulse)) {
    const run = runs.at(-1);
    if (run && run[0].tied === token.tied) run.push(token);
    else runs.push([token]);
  }
  return runs.map((run, index) => {
    const signs = run.map((token, rank) => <Sign key={rank} token={token} />);
    return run[0].tied ? <u key={index}>{signs}</u> : <span key={index}>{signs}</span>;
  });
}
