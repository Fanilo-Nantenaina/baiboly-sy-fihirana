import type { Notice } from "../../application/about/notices";
import { Screen } from "../templates/Screen";

interface NoticePageProps {
  notice: Notice;
  onBack: () => void;
}

export function NoticePage({ notice, onBack }: NoticePageProps) {
  const { title, opening, parts } = notice;
  return (
    <Screen title={title} onBack={onBack} scrollKey={title}>
      <p className="summary summary--lead notice__opening">{opening}</p>
      {parts.map(({ title, text }) => (
        <section key={title} className="notice__part">
          <h2 className="notice__title">{title}</h2>
          <p>{text}</p>
        </section>
      ))}
    </Screen>
  );
}
