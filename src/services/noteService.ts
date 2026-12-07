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

const token = import.meta.env.DEV
  ? import.meta.env.VITE_NOTEHUB_TOKEN?.trim()
  : "";
const noteClient = axios.create({
  baseURL: token ? "https://notehub-public.goit.study/api" : "/api",
  headers: token ? { Authorization: "Bearer " + token } : undefined,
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
  const path = token ? "/notes/" + encodeURIComponent(id) : "/notes";
  const { data } = await noteClient.delete<Note>(
    path,
    token ? undefined : { params: { id } },
  );
  return data;
}
