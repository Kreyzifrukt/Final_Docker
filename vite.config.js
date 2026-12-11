import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Налаштування Vite та підключення підтримки React.
export default defineConfig({
  plugins: [react()],
});
