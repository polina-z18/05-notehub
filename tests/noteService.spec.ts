import { expect, test } from "@playwright/test";
import axios from "axios";
import type { AxiosAdapter } from "axios";
import {
  createNote,
  deleteNote,
  fetchNotes,
  NoteHubConfigurationError,
} from "../src/services/noteService";

test("GoIT requests use Bearer authorization and path-based deletion", async () => {
  const calls: {
    method: string | undefined;
    url: string;
    authorization: unknown;
    params: unknown;
  }[] = [];
  const originalAdapter = axios.defaults.adapter;
  const adapter: AxiosAdapter = async (config) => {
    calls.push({
      method: config.method,
      url: (config.baseURL ?? "") + (config.url ?? ""),
      authorization: config.headers.get("Authorization"),
      params: config.params,
    });
    return {
      data:
        config.method === "get" ? { notes: [], totalPages: 0 } : { id: "n1" },
      status: 200,
      statusText: "OK",
      headers: {},
      config,
    };
  };
  axios.defaults.adapter = adapter;
  const originalToken = process.env.VITE_NOTEHUB_TOKEN;
  process.env.VITE_NOTEHUB_TOKEN = "placeholder-for-test";

  try {
    await fetchNotes({ page: 2, perPage: 12, search: "Work" });
    await createNote({ title: "Test note", content: "", tag: "Todo" });
    await deleteNote("n1");
    await expect(deleteNote("n1", "")).rejects.toBeInstanceOf(
      NoteHubConfigurationError,
    );
  } finally {
    axios.defaults.adapter = originalAdapter;
    if (originalToken === undefined) delete process.env.VITE_NOTEHUB_TOKEN;
    else process.env.VITE_NOTEHUB_TOKEN = originalToken;
  }

  expect(calls.map(({ method, url }) => [method, url])).toEqual([
    ["get", "https://notehub-public.goit.study/api/notes"],
    ["post", "https://notehub-public.goit.study/api/notes"],
    ["delete", "https://notehub-public.goit.study/api/notes/n1"],
  ]);
  expect(calls.map(({ authorization }) => authorization)).toEqual(
    Array(3).fill("Bearer placeholder-for-test"),
  );
  expect(calls[0].params).toEqual({ page: 2, perPage: 12, search: "Work" });
});
