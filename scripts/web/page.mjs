/** La page et sa fiche d’installation. */
import { createHash } from "node:crypto";

const NAME = "Baiboly sy Fihirana";
const DESCRIPTION = "Baiboly, fihirana, litorjia ary perikopa, na dia tsy misy aterineto aza.";
const LIGHT = "#fdfaf8";
const DARK = "#161211";
const BRAND = "#7a1f2b";

export const manifest = {
  name: NAME,
  short_name: "Baiboly",
  description: DESCRIPTION,
  lang: "mg",
  start_url: "./",
  scope: "./",
  display: "standalone",
  background_color: LIGHT,
  theme_color: LIGHT,
  icons: [192, 512].map((size) => ({
    src: `${size}.png`,
    sizes: `${size}x${size}`,
    type: "image/png",
    purpose: "any maskable",
  })),
};

/**
 * La page n’exécute que ses propres scripts, et ne parle qu’à son site et à celui de la méditation du jour.
 * La première visite reçoit tout en un seul fichier, d’où les adresses `blob:`. Safari 15 ne lance WebAssembly qu’avec `unsafe-eval`.
 */
const rulesFor = (scripts) =>
  [
    "default-src 'none'",
    `script-src 'self' blob: ${scripts.join(" ")} 'wasm-unsafe-eval' 'unsafe-eval'`,
    "worker-src 'self' blob:",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self'",
    "connect-src 'self' https://www.fjkm.mg",
    "manifest-src 'self'",
    "base-uri 'none'",
    "form-action 'none'",
  ].join("; ");
const RULES = "__RULES__";

const proofOf = (script) => `'sha256-${createHash("sha256").update(script).digest("base64")}'`;
const escaped = (script) => script.replaceAll("</script", "<\\/script");

const HEAD = `
    <meta http-equiv="Content-Security-Policy" content="${RULES}" />
    <meta name="description" content="${DESCRIPTION}" />
    <meta name="robots" content="noindex" />
    <meta name="color-scheme" content="light dark" />
    <meta name="theme-color" content="${LIGHT}" />
    <meta name="mobile-web-app-capable" content="yes" />
    <meta name="apple-mobile-web-app-capable" content="yes" />
    <meta name="apple-mobile-web-app-title" content="Baiboly" />
    <link rel="manifest" href="manifest.webmanifest" />
    <link rel="icon" type="image/png" href="192.png" />
    <link rel="apple-touch-icon" href="180.png" />
    <style>
      html:not([data-mode]) { background: ${LIGHT} !important; color: #6b5f5a; }
      @media (prefers-color-scheme: dark) {
        html:not([data-mode]) { background: ${DARK} !important; color: #b3a8a2; }
      }
      body { margin: 0; }
      .splash { position: fixed; inset: 0; z-index: 100; display: grid; place-items: center; pointer-events: none; }
      .splash__mark { width: 112px; height: 112px; }
      .splash__leaf { fill: #efe6d8; }
      .splash__arrival { position: absolute; top: calc(50% + 84px); width: min(76vw, 300px); text-align: center; font: 15px/1.45 system-ui, sans-serif; opacity: 0; transition: opacity 0.3s; }
      .splash[data-busy] .splash__arrival { opacity: 1; }
      :root:is([data-entrance="dawning"], [data-entrance="playing"]) .splash__arrival { opacity: 0; }
      .splash__track { height: 4px; margin-bottom: 14px; border-radius: 2px; overflow: hidden; background: rgb(128 100 90 / 0.2); }
      .splash__bar { height: 100%; border-radius: 2px; background: ${BRAND}; transform: scaleX(0); transform-origin: 0 50%; transition: transform 0.3s; }
      @media (prefers-color-scheme: dark) { .splash__bar { background: #e8ad78; } }
    </style>`;

const ARRIVAL = `
      <div class="splash__arrival">
        <div class="splash__track"><div class="splash__bar"></div></div>
        <div class="splash__message"></div>
      </div>
    </div>
    <script>`;

/** L’interface arrive par le script de lancement : la page ne la réclame plus elle-même. */
export function pageOf(built, boot) {
  const page = built
    .replace(/\s*<script\b[^>]*\bsrc=[^>]*><\/script>/g, "")
    .replace(/\s*<link\b[^>]*\brel="(stylesheet|modulepreload)"[^>]*>/g, "")
    .replace("</title>", () => `</title>${HEAD}`)
    .replace(/<\/svg>\s*<\/div>/, () => `</svg>${ARRIVAL}${escaped(boot)}</script>`);
  const tidy = page.replace(/\n\s+/g, "\n");
  const scripts = [...tidy.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(([, code]) =>
    proofOf(code),
  );
  return tidy.replace(RULES, () => rulesFor(scripts));
}

/** La page de présentation : elle ne demande à GitHub que le numéro de la dernière version. */
export function presentationOf({ language, folder, title, description, body }, script, style) {
  const site = folder ? "../../" : "../";
  const code = escaped(script);
  const rules = [
    "default-src 'none'",
    `script-src ${proofOf(code)}`,
    "style-src 'self'",
    "img-src 'self'",
    "font-src 'self'",
    "connect-src https://api.github.com",
    "base-uri 'none'",
    "form-action 'none'",
  ].join("; ");
  return `<!doctype html>
<html lang="${language}" id="top">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<meta http-equiv="Content-Security-Policy" content="${rules}" />
<title>${title}</title>
<meta name="description" content="${description}" />
<meta property="og:title" content="${title}" />
<meta property="og:description" content="${description}" />
<meta name="color-scheme" content="light dark" />
<link rel="icon" type="image/png" href="${site}192.png" />
<link rel="stylesheet" href="${site}${style}" />
<script>${code}</script>
</head>
<body>
${body}
</body>
</html>
`;
}
