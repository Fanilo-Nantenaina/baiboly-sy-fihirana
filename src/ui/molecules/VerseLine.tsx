import type { Verse } from "../../domain/types";

export function VerseLine({ verse, showChapter }: { verse: Verse; showChapter: boolean }) {
  return (
    <>
      {verse.heading && <h4 className="verse-heading">{verse.heading}</h4>}
      <p className="verse">
        <sup className="verse__number">{showChapter ? `${verse.chapter}:${verse.n}` : verse.n}</sup>
        {verse.text}
        {verse.notes?.map((note) => (
          <span key={note} className="verse__note">
            {" "}
            [{note}]
          </span>
        ))}
      </p>
    </>
  );
}
