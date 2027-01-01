import { Landscape } from "../../ui/art/Landscape";

const ORBITS = [128, 152, 178, 206];

/** L’app sur un ordinateur et sur un téléphone, devant le soleil qui se lève. */
export function Devices() {
  return (
    <svg className="devices" viewBox="0 0 540 330" aria-hidden>
      <g className="devices__orbits">
        {ORBITS.map((radius) => (
          <circle key={radius} cx="280" cy="168" r={radius} />
        ))}
      </g>
      <circle className="devices__sun" cx="280" cy="168" r="112" />
      <g transform="rotate(-4 220 180)">
        <rect className="devices__case" x="76" y="84" width="288" height="184" rx="14" />
        <rect className="devices__screen" x="86" y="94" width="268" height="164" rx="7" />
        <svg x="86" y="94" width="268" height="78" viewBox="0 0 400 116">
          <Landscape />
        </svg>
        <text className="devices__reference" x="106" y="196">
          Jaona 3:16
        </text>
        <text className="devices__verse" x="106" y="217">
          <tspan>Fa toy izao no nitiavan’Andriamanitra</tspan>
          <tspan x="106" dy="17">
            izao tontolo izao…
          </tspan>
        </text>
        <path className="devices__base" d="M48 268h344v6q-5 14-18 14H66q-13 0-18-14Z" />
      </g>
      <g transform="rotate(7 414 196)">
        <rect className="devices__case" x="356" y="98" width="112" height="204" rx="20" />
        <rect className="devices__screen" x="363" y="105" width="98" height="190" rx="14" />
        <text className="devices__number" x="377" y="146">
          452
        </text>
        <path className="devices__lines" d="M377 166h66M377 180h54M377 194h62M377 208h40" />
        <path
          className="devices__lines devices__lines--soft"
          d="M377 230h60M377 244h68M377 258h48"
        />
        <rect className="devices__dock" x="383" y="272" width="58" height="13" rx="6.5" />
      </g>
      <path className="devices__sparks" d="M92 46v18m-9-9h18M498 64v14m-7-7h14M34 214v12m-6-6h12" />
    </svg>
  );
}
