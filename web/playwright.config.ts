import { defineConfig } from "@playwright/test";

// Needs the backend running on :3001 with seeded dev users.
export default defineConfig({
  testDir: "./e2e",
  workers: 1,
  use: { baseURL: "http://localhost:3000" },
  webServer: { command: "npm run start", url: "http://localhost:3000/login", reuseExistingServer: true },
});
