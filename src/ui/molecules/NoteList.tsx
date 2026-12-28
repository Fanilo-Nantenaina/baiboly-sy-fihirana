import { titled } from "../../domain/release";

/** Nouveautés d’une version : le nom de chacune, puis ce qui change. */
export function NoteList({ notes }: { notes: string[] }) {
  if (notes.length === 0) return null;
  return (
    <ul className="news">
      {notes.map((note) => {
        const { title, text } = titled(note);
        return (
          <li key={note}>
            {title && <strong>{title}</strong>}
            {text}
          </li>
        );
      })}
    </ul>
  );
}
