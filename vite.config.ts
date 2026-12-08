import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv } from "vite";
import type { Connect, Plugin } from "vite";
import { forwardNotes } from "./server/notehub.ts";

function notesApi(token: string | undefined): Plugin {
  const handle: Connect.NextHandleFunction = (req, res, next) => {
    const url = new URL(
      req.url ?? "/",
      "http://" + (req.headers.host ?? "localhost"),
    );
    if (!/^\/api\/notes(?:\/|$)/.test(url.pathname)) {
      next();
      return;
    }

    async function respond(): Promise<void> {
      const headers = new Headers();
      for (const [key, value] of Object.entries(req.headers)) {
        if (value)
          headers.set(key, Array.isArray(value) ? value.join(", ") : value);
      }
      const method = req.method ?? "GET";
      let body: string | undefined;
      if (method === "POST") {
        const chunks: Buffer[] = [];
        let size = 0;
        for await (const chunk of req as AsyncIterable<Buffer>) {
          size += chunk.length;
          if (size <= 20_000) chunks.push(chunk);
        }
        if (size > 20_000) {
          res.writeHead(413, { "Content-Type": "application/json" });
          res.end(JSON.stringify({ message: "Note is too large." }));
          return;
        }
        body = Buffer.concat(chunks).toString("utf8");
      }
      const request = new Request(url, { method, headers, body });
      const response = await forwardNotes(request, token);
      res.writeHead(response.status, Object.fromEntries(response.headers));
      res.end(Buffer.from(await response.arrayBuffer()));
    }

    void respond().catch(next);
  };

  return {
    name: "notehub-api",
    configureServer: (server) => {
      server.middlewares.use(handle);
    },
    configurePreviewServer: (server) => {
      server.middlewares.use(handle);
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), [
    "NOTEHUB_TOKEN",
    "VITE_NOTEHUB_TOKEN",
  ]);
  return {
    envPrefix: "NOTEHUB_PUBLIC_",
    server: {
      fs: {
        deny: [
          ".env",
          ".env.*",
          "*.{crt,pem}",
          "**/.git/**",
          "**/api/**",
          "**/server/**",
          "**/src/services/noteService.ts",
        ],
      },
    },
    plugins: [react(), notesApi(env.VITE_NOTEHUB_TOKEN ?? env.NOTEHUB_TOKEN)],
  };
});
