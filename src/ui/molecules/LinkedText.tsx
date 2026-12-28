import { useWords } from "../../application/language/store";
import { splitLinks } from "../../domain/links";
import type { PassageLink } from "../../domain/types";

interface LinkedTextProps {
  text: string;
  start?: number;
  links: PassageLink[];
  onOpen: (query: string) => void;
}

export function LinkedText({ text, start, links, onOpen }: LinkedTextProps) {
  const { actions } = useWords();
  return splitLinks(text, links, start).map(({ text: part, query }, index) =>
    query === undefined ? (
      part
    ) : (
      <a
        key={index}
        href={`#${query}`}
        className="text-link"
        aria-label={actions.openItem(query)}
        onClick={(event) => {
          event.preventDefault();
          event.stopPropagation();
          onOpen(query);
        }}
      >
        {part}
      </a>
    ),
  );
}
