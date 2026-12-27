import { useToday } from "../../application/useNow";
import { formatDayOfMonth, weekday } from "../../domain/dates";
import { Landscape } from "../art/Landscape";

/** Ouverture de l’accueil : le jour, posé sur le paysage. */
export function HomeHero() {
  const day = useToday();
  return (
    <header className="hero">
      <Landscape />
      <div className="hero__words">
        <span className="flourish">Fiadanana ho anao</span>
        <p className="hero__day">
          {weekday(day)}
          <br />
          {formatDayOfMonth(day)}
        </p>
      </div>
    </header>
  );
}
