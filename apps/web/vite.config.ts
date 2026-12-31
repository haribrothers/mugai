import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// The core answers under the same address as the page, as a server will.
const proxy = { "/rpc": `http://127.0.0.1:${process.env.MUGAI_CORE_PORT ?? 4850}` };

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: { port: 5180, strictPort: true, host: "127.0.0.1", proxy },
  preview: { port: 5180, strictPort: true, host: "127.0.0.1", proxy },
  build: { chunkSizeWarningLimit: 2000 },
});
