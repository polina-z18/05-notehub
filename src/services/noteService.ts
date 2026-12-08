import axios from "axios";
import type { NewNote, Note } from "../types/note";

export interface FetchNotesResponse {
  notes: Note[];
  totalPages: number;
}

export interface FetchNotesParams {
  page: number;
  perPage: number;
  search: string;
  signal?: AbortSignal;
}

export class NoteHubConfigurationError extends Error {}

function authorizedClient(
  value = import.meta.env?.VITE_NOTEHUB_TOKEN ??
    process.env.VITE_NOTEHUB_TOKEN ??
    process.env.NOTEHUB_TOKEN,
) {
  const token = value?.trim();
  if (!token) throw new NoteHubConfigurationError("NoteHub is not configured.");

  return axios.create({
    baseURL: "https://notehub-public.goit.study/api",
    headers: { Authorization: "Bearer " + token },
    timeout: 9_000,
    maxRedirects: 0,
  });
}

export async function fetchNotes(
  { page, perPage, search, signal }: FetchNotesParams,
  token?: string,
): Promise<FetchNotesResponse> {
  const { data } = await authorizedClient(token).get<FetchNotesResponse>(
    "/notes",
    {
      params: { page, perPage, ...(search ? { search } : {}) },
      signal,
    },
  );
  return data;
}

export async function createNote(note: NewNote, token?: string): Promise<Note> {
  const { data } = await authorizedClient(token).post<Note>("/notes", note);
  return data;
}

export async function deleteNote(
  id: Note["id"],
  token?: string,
): Promise<Note> {
  const { data } = await authorizedClient(token).delete<Note>(
    "/notes/" + encodeURIComponent(id),
  );
  return data;
}
