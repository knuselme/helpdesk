import { randomUUID } from "node:crypto";
import { expect, type APIRequestContext } from "@playwright/test";

/**
 * Creates an agent through the admin API. `adminRequest` must already be signed
 * in as an admin (e.g. `page.request` after `loginAsAdmin(page)`).
 */
export async function createAgent(adminRequest: APIRequestContext) {
  const id = randomUUID().slice(0, 8);
  const agent = {
    name: `E2E Agent ${id}`,
    email: `e2e-agent-${id}@example.com`,
    password: `agent-pass-${id}`,
  };

  const response = await adminRequest.post("/api/users", { data: agent });
  expect(response.status()).toBe(201);
  const { user } = await response.json();

  return { ...agent, id: user.id as string };
}
