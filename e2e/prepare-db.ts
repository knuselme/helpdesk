// Resets, migrates and seeds the test database. Playwright starts web servers
// before running globalSetup, so this runs as part of the server's command in
// playwright.config.ts instead.
import { execSync } from "child_process";
import path from "path";
import { loadTestEnv } from "./test-env";

const env = loadTestEnv();

// The reset below deletes all data, so refuse to touch a non-test database
const dbName = new URL(env.DATABASE_URL!).pathname.slice(1);
if (!dbName.endsWith("_test")) {
  throw new Error(`Refusing to reset "${dbName}": name must end with "_test"`);
}

const options = {
  cwd: path.resolve(__dirname, "../server"),
  stdio: "inherit",
  env: {
    ...process.env,
    PRISMA_USER_CONSENT_FOR_DANGEROUS_AI_ACTION: "Yes",
  },
} as const;

console.log(`Resetting test database "${dbName}"...`);
execSync("bunx prisma migrate reset --force", options);
// The reset leaves pg-boss's own schema alone, so drop it too. Otherwise jobs
// from earlier runs pile up, delay new ones and act on reused ticket ids.
// The server recreates it on startup.
execSync("bunx prisma db execute --stdin", {
  ...options,
  stdio: ["pipe", "inherit", "inherit"],
  input: "DROP SCHEMA IF EXISTS pgboss CASCADE;",
});
execSync("bun prisma/seed.ts", options);
console.log("Test database ready.");
