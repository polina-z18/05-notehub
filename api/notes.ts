import { forwardNotes } from "../server/notehub.js";

function handle(request: Request): Promise<Response> {
  return forwardNotes(
    request,
    process.env.NOTEHUB_TOKEN ?? process.env.VITE_NOTEHUB_TOKEN,
  );
}

export const GET = handle;
export const POST = handle;
