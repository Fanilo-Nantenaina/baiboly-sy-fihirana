import { useWords } from "../../application/language/store";
import { useToday } from "../../application/useNow";
import { Scene } from "../art/Scene";

/** Ouverture de l’accueil : le jour, posé sur le paysage. */
export function HomeHero() {
  const { home, dates } = useWords();
  const day = useToday();
  return (
    <header className="hero">
      <Scene />
      <div className="hero__words">
        <span className="flourish">{home.greeting}</span>
        <p className="hero__day">
          {dates.weekday(day)}
          <br />
          {dates.dayOfMonth(day)}
        </p>
      </div>
    </header>
  );
}
