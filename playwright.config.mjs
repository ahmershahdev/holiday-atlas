import { defineConfig } from "@playwright/test";

const baseURL = "http://127.0.0.1:3011";

export default defineConfig({
  testDir: "./tests/browser",
  forbidOnly: Boolean(process.env.CI),
  workers: 1,
  timeout: 45_000,
  expect: { timeout: 10_000 },
  use: {
    baseURL,
    trace: "retain-on-failure",
    reducedMotion: "reduce",
    launchOptions: { args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] },
  },
  webServer: {
    command: "npm start -- --hostname 127.0.0.1 --port 3011",
    url: baseURL,
    timeout: 60_000,
    env: { HOLIDAYOPS_URL: "" },
  },
});
