import type { Note } from "../../types/note";
import css from "./NoteList.module.css";

interface NoteListProps {
  notes: Note[];
  pendingId: Note["id"] | null;
  onDelete: (id: Note["id"]) => void;
}

export default function NoteList({
  notes,
  pendingId,
  onDelete,
}: NoteListProps) {
  return (
    <ul className={css.list}>
      {notes.map((note) => (
        <li key={note.id} className={css.listItem}>
          <h2 className={css.title}>{note.title}</h2>
          <p className={css.content}>{note.content}</p>
          <div className={css.footer}>
            <span className={css.tag}>{note.tag}</span>
            <button
              type="button"
              className={css.button}
              disabled={pendingId !== null}
              aria-label={"Delete " + note.title}
              onClick={() => onDelete(note.id)}
            >
              {pendingId === note.id ? "Deleting…" : "Delete"}
            </button>
          </div>
        </li>
      ))}
    </ul>
  );
}
