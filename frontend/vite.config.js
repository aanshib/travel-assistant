import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// The browser calls /api/... and Vite forwards it to the FastAPI backend.
const backend = process.env.BACKEND_URL || "http://127.0.0.1:8000";
const proxy = {
  "/api": { target: backend, changeOrigin: true, rewrite: (p) => p.replace(/^\/api/, "") },
};

export default defineConfig({
  plugins: [react()],
  server: { port: 5173, proxy },
  preview: { port: 5173, proxy },
});
