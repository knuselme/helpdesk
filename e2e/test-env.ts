import path from "path";
import dotenv from "dotenv";

const serverDir = path.resolve(__dirname, "../server");

// Loads the test settings into process.env, where the tests also read them.
// Values in the git-ignored .env.test.local win over the shared .env.test.
export function loadTestEnv(): Record<string, string> {
  const env: Record<string, string> = {};
  dotenv.config({
    path: [".env.test.local", ".env.test"].map((f) => path.join(serverDir, f)),
    processEnv: env,
    quiet: true,
  });
  if (!env.DATABASE_URL) {
    throw new Error("server/.env.test must define DATABASE_URL");
  }
  Object.assign(process.env, env);
  return env;
}
