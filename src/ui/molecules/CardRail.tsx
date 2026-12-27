import { Heading } from "../atoms/Heading";
import { LinkCard, type LinkCardProps } from "./LinkCard";

interface CardRailProps {
  title: string;
  subtitle?: string;
  cards: (LinkCardProps & { id: string })[];
}

export function CardRail({ title, subtitle, cards }: CardRailProps) {
  if (cards.length === 0) return null;
  return (
    <section className="related">
      <Heading level={3} subtitle={subtitle} leads>
        {title}
      </Heading>
      <div className="related__rail">
        {cards.map(({ id, ...card }) => (
          <LinkCard key={id} {...card} />
        ))}
      </div>
    </section>
  );
}
