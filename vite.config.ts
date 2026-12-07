import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv } from "vite";

export default defineConfig(({ command, mode, isPreview }) => ({
  plugins: [react()],
  // A deployed client never receives the bearer token.
  envPrefix: "NOTEHUB_PUBLIC_",
  define: {
    "import.meta.env.VITE_NOTEHUB_TOKEN":
      command === "serve" && !isPreview
        ? JSON.stringify(
            loadEnv(mode, process.cwd(), "").VITE_NOTEHUB_TOKEN ?? "",
          )
        : '""',
  },
}));
