import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

/** The gallery of parts: a page for the people who build the app, never shipped with it. */
export default defineConfig({
  base: "./",
  plugins: [react(), tailwindcss()],
  server: { port: 5190, strictPort: true },
  preview: { port: 5191, strictPort: true },
  build: { outDir: "dist", emptyOutDir: true, chunkSizeWarningLimit: 4000 },
});
