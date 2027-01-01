import { LANGUAGES, type Language } from "../../domain/language";
import { Emblem } from "../../ui/art/Emblem";
import { Devices } from "./Devices";
import { CODE, LATEST } from "./release";
import { WORDS } from "./words/index";

const NAME = "Baiboly sy Fihirana";

const DOWNLOAD = "M12 4v11M7.5 11 12 15.5 16.5 11M5 19.5h14";
const OPEN = "M7 17 17 7M9 7h8v8";
const PHONE = "M7 3h10v18H7ZM10.5 18h3";
const TABLET = "M5 3.5h14v17H5ZM10.5 17.5h3";
const COMPUTER = "M4.5 5h15v10.5h-15ZM2.5 19h19";

const Glyph = ({ line }: { line: string }) => (
  <svg className="glyph" viewBox="0 0 24 24" aria-hidden>
    <path d={line} />
  </svg>
);

interface CardProps {
  id: string;
  name: string;
  icon: string;
  /** Ce que propose le grand bouton à qui vient de cet appareil. */
  go: string;
  links: { label: string; format?: string; href: string; icon: string }[];
}

const Card = ({ id, name, icon, go, links }: CardProps) => (
  <article className="card" id={id} data-go={go}>
    <header>
      <Glyph line={icon} />
      <h3>{name}</h3>
      <small />
    </header>
    {links.map(({ label, format, href, icon: line }) => (
      <a key={label} href={href}>
        {label}
        {format && <span>{format}</span>}
        <Glyph line={line} />
      </a>
    ))}
  </article>
);

interface PageProps {
  language: Language;
  /** L’app, puis cette page dans chaque langue, vues d’ici. */
  app: string;
  addresses: Record<Language, string>;
}

/** Ce que l’on envoie à qui ne connaît pas encore l’app. */
export function Page({ language, app, addresses }: PageProps) {
  const words = WORDS[language];
  const web = { label: words.inBrowser, href: app, icon: OPEN };
  const android = { label: words.androidFile, format: ".apk", href: LATEST, icon: DOWNLOAD };
  return (
    <>
      <nav className="bar">
        <a className="brand" href="#top">
          <Emblem />
          {NAME}
        </a>
        <div className="languages" role="group" aria-label={words.languages}>
          {LANGUAGES.map(({ id, name }) => (
            <a
              key={id}
              href={addresses[id]}
              lang={id}
              aria-current={id === language ? "page" : undefined}
            >
              {name}
            </a>
          ))}
        </div>
      </nav>
      <main>
        <section className="hero">
          <div className="hero__words">
            <h1>
              {words.get} <em>{NAME}</em>
            </h1>
            <p>{words.description}</p>
            <a className="hero__go" href="#devices">
              <Glyph line={DOWNLOAD} />
              <span>{words.choose}</span>
            </a>
          </div>
          <Devices />
        </section>
        <h2 id="devices">{words.all}</h2>
        <div className="cards">
          <Card
            id="android"
            name="Android"
            icon={PHONE}
            go={words.getAndroid}
            links={[android, web]}
          />
          <Card id="apple" name={words.apple} icon={TABLET} go={words.openApp} links={[web]} />
          <Card
            id="computer"
            name={words.computer}
            icon={COMPUTER}
            go={words.openApp}
            links={[web]}
          />
        </div>
        <h2 id="help">{words.help}</h2>
        {words.questions.map(({ ask, answer }) => (
          <details key={ask}>
            <summary>{ask}</summary>
            <p>{answer}</p>
          </details>
        ))}
      </main>
      <footer className="bar">
        <a href={CODE}>{words.code}</a>
        <a href="#top">{words.top} ↑</a>
      </footer>
    </>
  );
}
