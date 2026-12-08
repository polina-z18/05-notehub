import { forwardNotes } from "../server/notehub.js";

function handle(request: Request): Promise<Response> {
  return forwardNotes(request);
}

export const GET = handle;
export const POST = handle;
