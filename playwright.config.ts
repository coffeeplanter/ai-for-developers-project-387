import { defineConfig, devices } from "@playwright/test";

import { API_BASE_URL, API_PORT, UI_BASE_URL, UI_PORT } from "./e2e/urls";

// Сценарии делят один сервер с in-memory состоянием, поэтому выполняются строго последовательно.
export default defineConfig({
  testDir: "e2e",
  fullyParallel: false,
  workers: 1,
  reporter: "list",
  expect: {
    timeout: 5_000,
  },
  use: {
    baseURL: UI_BASE_URL,
    trace: "retain-on-failure",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
  webServer: [
    {
      // Настоящий API-сервер на тестовом порту; состояние чистое при старте.
      command: "npx tsx server/src/index.ts",
      url: `${API_BASE_URL}/health`,
      env: { NODE_ENV: "test", PORT: String(API_PORT) },
      reuseExistingServer: false,
      timeout: 30_000,
    },
    {
      // Сборка клиента и vite preview: /api уходит на сервер через прокси,
      // адрес которого задаётся переменной API_PROXY_TARGET (см. client/vite.config.ts).
      command: `npm run build && npx vite preview --port ${UI_PORT} --strictPort`,
      cwd: "client",
      url: UI_BASE_URL,
      env: { API_PROXY_TARGET: API_BASE_URL },
      reuseExistingServer: false,
      timeout: 120_000,
    },
  ],
});
