import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// Адрес API-сервера для проксирования /api. В dev-режиме это :3000;
// e2e-прогон подставляет свой порт через API_PROXY_TARGET (см. playwright.config.ts).
const apiProxyTarget = process.env.API_PROXY_TARGET ?? "http://127.0.0.1:3000";

export default defineConfig({
  plugins: [react()],
  server: {
    host: "127.0.0.1",
    proxy: {
      "/api": apiProxyTarget,
    },
  },
  preview: {
    host: "127.0.0.1",
    proxy: {
      "/api": apiProxyTarget,
    },
  },
});
