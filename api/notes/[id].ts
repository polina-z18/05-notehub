import { forwardNotes } from "../../server/notehub.js";

export function DELETE(request: Request): Promise<Response> {
  return forwardNotes(
    request,
    process.env.NOTEHUB_TOKEN ?? process.env.VITE_NOTEHUB_TOKEN,
  );
}
