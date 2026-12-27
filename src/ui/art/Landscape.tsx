import { Ravinala } from "./Ravinala";
import { Sky } from "./Sky";

function Chapel({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path className="art__wall" d="M0 46V22L13 12 26 22V46ZM26 46V8H40V46Z" />
      <path className="art__roof" d="M24.5 8.5 33-12 41.5 8.5Z" />
      <path className="art__eave" d="M-3 23.5 13 10.5 26 21M33-12V-22M29-18H37" />
      <path
        className="art__roof"
        d="M9.5 46V37a3.5 3.5 0 0 1 7 0V46ZM30.5 25V20a2.5 2.5 0 0 1 5 0V25ZM30.5 38V33a2.5 2.5 0 0 1 5 0V38Z"
      />
    </g>
  );
}

function House({ x, y, size = 1 }: { x: number; y: number; size?: number }) {
  return (
    <g className="art__house" transform={`translate(${x} ${y}) scale(${size})`}>
      <path className="art__wall" d="M0 30V12L11 0 22 12V30Z" />
      <path className="art__eave" d="M-3 14 11-2 25 14" />
      <path className="art__roof" d="M8.5 30V22H13.5V30Z" />
    </g>
  );
}

/** Collines, bien au-delà du cadre : un écran large en montre davantage. */
const FAR =
  "M-3200 210V138H-900C-840 138-800 150-730 144S-600 118-520 130-400 160-320 146-200 120-130 140-26 172 0 154C40 126 78 118 122 132S210 102 262 116 346 98 400 122 486 150 548 132 668 104 742 124 880 148 950 130 1060 128 1150 128H3600V210Z";
const MID =
  "M-3200 210V164H-900C-830 164-790 176-720 168S-590 146-510 156-390 182-310 170-190 148-120 162-26 190 0 176C52 148 104 148 158 160S268 132 318 144 376 138 400 146 470 172 540 160 660 136 730 148 870 172 940 160 1070 152 1150 152H3600V210Z";
const NEAR =
  "M-3200 210V186H-900C-830 186-780 198-710 192S-580 170-500 178-380 202-300 192-190 172-120 182-26 206 0 194C62 166 120 170 182 180S320 156 400 170 500 194 570 184 700 164 770 174 900 194 970 184 1080 178 1150 178H3600V210Z";

/** Matin sur les Hautes Terres : collines, rizières, église de brique et ravinala. */
export function Landscape() {
  return (
    <svg
      className="art landscape"
      viewBox="0 0 400 210"
      preserveAspectRatio="xMaxYMax slice"
      aria-hidden
    >
      <Sky x={322} y={58} />
      <path
        className="art__birds"
        d="M362 104c4-5 8-5 11 0 3-5 7-5 11 0M380 90c3-4 6-4 8 0 2-4 5-4 8 0"
      />
      <path className="art__hill art__far" d={FAR} />
      <path className="art__hill art__hill--mid art__mid" d={MID} />
      <g className="art__village">
        <House x={164} y={141} size={0.8} />
        <House x={192} y={135} />
        <Chapel x={236} y={115} />
      </g>
      <g className="art__near">
        <path className="art__hill art__hill--near" d={NEAR} />
        <path
          className="art__terraces"
          d="M212 189C258 177 316 171 388 178S500 198 572 191M182 199C244 186 322 182 400 189S500 206 590 200M252 206C300 197 356 195 400 199"
        />
      </g>
      <Ravinala x={330} y={194} size={0.92} />
      <Ravinala x={371} y={205} size={0.6} />
    </svg>
  );
}
