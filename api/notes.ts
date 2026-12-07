import axios from "axios";
import { NOTE_TAGS } from "../src/types/note.js";

const origin = "https://notehub-public.goit.study/api/notes";
const noCache = { "Cache-Control": "no-store" };

function failure(message: string, status: number): Response {
  return Response.json({ message }, { status, headers: noCache });
}

async function forward(
  request: Request,
  method: "GET" | "POST" | "DELETE",
): Promise<Response> {
  const token = process.env.VITE_NOTEHUB_TOKEN?.trim();
  if (!token) return failure("NoteHub is not configured.", 503);
  const url = new URL(request.url);
  const headers = { Authorization: "Bearer " + token };
  const requestingOrigin = request.headers.get("origin");
  if (method !== "GET" && requestingOrigin && requestingOrigin !== url.origin) {
    return failure("Origin not allowed.", 403);
  }
  let endpoint = origin;
  let params: Record<string, string> | undefined;
  let data: unknown;
  if (method === "GET") {
    const page = url.searchParams.get("page") ?? "1";
    const perPage = url.searchParams.get("perPage") ?? "12";
    const search = url.searchParams.get("search") ?? "";
    if (
      !/^[1-9]\d{0,5}$/.test(page) ||
      !/^[1-9]\d?$/.test(perPage) ||
      search.length > 200
    ) {
      return failure("Invalid search or pagination parameters.", 400);
    }
    params = { page, perPage, ...(search ? { search } : {}) };
  } else if (method === "DELETE") {
    const id = url.searchParams.get("id") ?? "";
    if (!/^[a-z\d_-]{1,80}$/i.test(id)) return failure("Invalid note ID.", 400);
    endpoint += "/" + encodeURIComponent(id);
  } else {
    let payload: unknown;
    try {
      const body = await request.text();
      if (body.length > 5000) return failure("Note is too large.", 413);
      payload = JSON.parse(body);
    } catch {
      return failure("Invalid JSON.", 400);
    }
    if (!payload || typeof payload !== "object")
      return failure("Invalid note.", 400);
    const { title, content, tag } = payload as Record<string, unknown>;
    if (
      typeof title !== "string" ||
      title.trim().length < 3 ||
      title.trim().length > 50 ||
      typeof content !== "string" ||
      content.length > 500 ||
      !NOTE_TAGS.some((value) => value === tag)
    ) {
      return failure("Invalid note title, content or tag.", 400);
    }
    data = { title: title.trim(), content, tag };
  }

  try {
    const response = await axios.request<unknown>({
      url: endpoint,
      method,
      params,
      data,
      headers,
      timeout: 9_000,
    });
    return Response.json(response.data, {
      status: response.status,
      headers: noCache,
    });
  } catch (error) {
    if (axios.isAxiosError(error)) {
      const status = error.response?.status;
      if (status === 404) return failure("Note not found.", 404);
      if (status === 400) return failure("The note request was rejected.", 400);
      if (status === 429)
        return failure("Too many requests. Try again shortly.", 429);
    }
    return failure("The NoteHub service is temporarily unavailable.", 502);
  }
}

export const GET = (request: Request): Promise<Response> =>
  forward(request, "GET");
export const POST = (request: Request): Promise<Response> =>
  forward(request, "POST");
export const DELETE = (request: Request): Promise<Response> =>
  forward(request, "DELETE");
