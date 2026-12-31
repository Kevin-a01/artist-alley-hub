import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";

// Frontend och demo-API ligger i samma repo, men Pawsisters används aldrig.
export default defineConfig({
  root: "client",
  plugins: [react()],
  server: {
    port: 5173,
    proxy: { "/api": "http://127.0.0.1:5062" },
  },
  build: { outDir: "../dist", emptyOutDir: true },
});
