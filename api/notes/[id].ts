import { forwardNotes } from "../../server/notehub.js";

export function DELETE(request: Request): Promise<Response> {
  return forwardNotes(request);
}
