import axios from "axios";
import type { NewNote, Note } from "../types/note";

export interface FetchNotesResponse {
  notes: Note[];
  totalPages: number;
}

interface FetchNotesParams {
  page: number;
  perPage: number;
  search: string;
  signal?: AbortSignal;
}

export const notesQueryKey = ["notes"] as const;

const noteClient = axios.create({
  baseURL: "/api",
  timeout: 12_000,
});

export async function fetchNotes({
  page,
  perPage,
  search,
  signal,
}: FetchNotesParams): Promise<FetchNotesResponse> {
  const { data } = await noteClient.get<FetchNotesResponse>("/notes", {
    params: { page, perPage, ...(search ? { search } : {}) },
    signal,
  });
  return data;
}

export async function createNote(note: NewNote): Promise<Note> {
  const { data } = await noteClient.post<Note>("/notes", note);
  return data;
}

export async function deleteNote(id: Note["id"]): Promise<Note> {
  const { data } = await noteClient.delete<Note>(
    "/notes/" + encodeURIComponent(id),
  );
  return data;
}
