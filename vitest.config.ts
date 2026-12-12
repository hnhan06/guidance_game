import { defineConfig } from "vitest/config";
import path from "path";

export default defineConfig({
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
      "@/database": path.resolve(__dirname, "./src/database"),
      "@/extensions": path.resolve(__dirname, "./src/extensions"),
      "@/backend": path.resolve(__dirname, "./src/backend"),
      "@/frontend": path.resolve(__dirname, "./src/frontend"),
    },
  },
});
