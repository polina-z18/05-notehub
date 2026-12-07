import { useCallback, useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useDebouncedCallback } from "use-debounce";
import { createNote, deleteNote, fetchNotes } from "../../services/noteService";
import type { NewNote, Note } from "../../types/note";
import Modal from "../Modal/Modal";
import NoteForm from "../NoteForm/NoteForm";
import NoteList from "../NoteList/NoteList";
import Pagination from "../Pagination/Pagination";
import SearchBox from "../SearchBox/SearchBox";
import css from "./App.module.css";

const perPage = 12;
const notesKey = ["notes"] as const;

export default function App() {
  const queryClient = useQueryClient();
  const [searchValue, setSearchValue] = useState("");
  const [{ search, page }, setFilters] = useState({ search: "", page: 1 });
  const [isFormOpen, setIsFormOpen] = useState(false);
  const closeForm = useCallback(() => setIsFormOpen(false), []);
  const applySearch = useDebouncedCallback((value: string) => {
    const trimmed = value.trim();
    setFilters((current) =>
      current.search === trimmed ? current : { search: trimmed, page: 1 },
    );
  }, 350);

  function handleSearch(value: string): void {
    setSearchValue(value);
    applySearch(value);
  }

  const notesQuery = useQuery({
    queryKey: [...notesKey, search, page, perPage],
    queryFn: ({ signal }) => fetchNotes({ search, page, perPage, signal }),
    placeholderData: (previous, previousQuery) =>
      previousQuery?.queryKey[1] === search ? previous : undefined,
  });

  const totalPages = notesQuery.data?.totalPages ?? 0;
  const targetPage = Math.max(1, totalPages);
  const needsPageReset =
    !!notesQuery.data && !notesQuery.isPlaceholderData && page > targetPage;

  useEffect(() => {
    if (needsPageReset) setFilters({ search, page: targetPage });
  }, [needsPageReset, search, targetPage]);

  const addMutation = useMutation({
    mutationFn: createNote,
    onSuccess: async () => {
      applySearch.cancel();
      setSearchValue("");
      setFilters({ search: "", page: 1 });
      await queryClient.invalidateQueries({ queryKey: notesKey });
      closeForm();
    },
  });

  const deleteMutation = useMutation({
    mutationFn: deleteNote,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: notesKey }),
  });

  async function handleCreate(note: NewNote): Promise<void> {
    await addMutation.mutateAsync(note);
  }

  function handleDelete(id: Note["id"]): void {
    if (!deleteMutation.isPending) deleteMutation.mutate(id);
  }

  const notes = notesQuery.data?.notes ?? [];
  const pageForControls = Math.min(page, targetPage);

  return (
    <div className={css.app}>
      <header className={css.toolbar}>
        <h1 className={css.heading}>NoteHub</h1>
        <SearchBox value={searchValue} onChange={handleSearch} />
        {!notesQuery.isError && totalPages > 1 && (
          <Pagination
            page={pageForControls}
            totalPages={totalPages}
            onChange={(nextPage) => setFilters({ search, page: nextPage })}
          />
        )}
        <button
          type="button"
          className={css.button}
          onClick={() => setIsFormOpen(true)}
        >
          Create note +
        </button>
      </header>

      <main id="notes" aria-busy={notesQuery.isFetching || needsPageReset}>
        {(notesQuery.isPending || needsPageReset || notesQuery.isFetching) && (
          <p className={css.status} role="status">
            Loading notes…
          </p>
        )}
        {notesQuery.isError && (
          <div className={css.status} role="alert">
            Could not load notes.{" "}
            <button
              type="button"
              className={css.button}
              onClick={() => void notesQuery.refetch()}
            >
              Retry
            </button>
          </div>
        )}
        {deleteMutation.isError && (
          <p className={css.status} role="alert">
            Could not delete the note. Please try again.
          </p>
        )}
        {notesQuery.isSuccess &&
          !notesQuery.isFetching &&
          !needsPageReset &&
          notes.length === 0 && (
            <p className={css.status} role="status">
              {search
                ? "No matching notes."
                : "No notes yet. Create your first note!"}
            </p>
          )}
        {!notesQuery.isError && !needsPageReset && notes.length > 0 && (
          <NoteList
            notes={notes}
            onDelete={handleDelete}
            pendingId={
              deleteMutation.isPending ? deleteMutation.variables : null
            }
          />
        )}
      </main>

      {isFormOpen && (
        <Modal label="Create note" onClose={closeForm}>
          <NoteForm onCancel={closeForm} onCreate={handleCreate} />
        </Modal>
      )}
    </div>
  );
}
