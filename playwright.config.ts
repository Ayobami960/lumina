import { defineConfig, devices} from "@playwright/test";

const baseURL = process.env.E2E_BASE_URL ?? "http://localhost:3000";


export default defineConfig({
    testDir: "e2e",
    timeout: 60_000,
    expect: { timeout: 15_000},
    fullyParallel: true,
    retries: process.env.CI ? 1 : 0,
    reporter: process.env.CI ? "github" : "list",
    use: {
        baseURL,
        trace: "on-first-retry",
        screenshot: "only-on-failure",
        video: "retain-on-failure",
    },
    projects: [
        {
            name: "desktop",
            use: { ...devices["Desktop Chrome"], channel: "chrome"},
        },

        {
            name: "mobile",
            use: { ...devices["Pixel 7"], channel: "chrome"},   
        }
    ],
    webServer: {
        command: "pnpm dev",
        url: baseURL,
        reuseExistingServer: true,
        timeout: 120_000,
    },
});