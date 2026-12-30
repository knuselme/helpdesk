import { test, expect, type Browser, type Page } from "@playwright/test";
import { expectLoginPage, login, loginAsAdmin } from "../fixtures/auth";
import { createTicket, waitForOpen } from "../fixtures/tickets";
import { createAgent } from "../fixtures/users";

/** Signs in an agent in a browser context of their own, next to the admin's. */
async function openAgentSession(
  browser: Browser,
  agent: { email: string; password: string }
) {
  const context = await browser.newContext();
  const page = await context.newPage();
  await login(page, agent);
  await expect(page).toHaveURL("/");
  return page;
}

/** Submits the login form and returns the status of the sign-in request. */
async function attemptLogin(
  page: Page,
  credentials: { email: string; password: string }
) {
  const signIn = page.waitForResponse((resp) =>
    resp.url().includes("/api/auth/sign-in/email")
  );
  await login(page, credentials);
  return (await signIn).status();
}

async function openEditDialog(adminPage: Page, name: string) {
  await adminPage.goto("/users");
  await adminPage.getByRole("button", { name: `Edit ${name}` }).click();
}

async function saveUser(adminPage: Page) {
  await adminPage.getByRole("button", { name: /save changes/i }).click();
  await expect(
    adminPage.getByRole("heading", { name: /^edit user$/i })
  ).toBeHidden();
}

test.describe("Agent access", () => {
  test.beforeEach(async ({ page }) => {
    await loginAsAdmin(page);
  });

  test("should keep an agent out of user management", async ({
    page,
    browser,
  }) => {
    const agent = await createAgent(page.request);
    const agentPage = await openAgentSession(browser, agent);

    // Wait for the signed-in navigation before asserting something is absent
    await expect(agentPage.getByText(agent.name)).toBeVisible();
    await expect(
      agentPage.getByRole("link", { name: /^tickets$/i })
    ).toBeVisible();
    await expect(
      agentPage.getByRole("link", { name: /^users$/i })
    ).toHaveCount(0);

    await agentPage.goto("/users");
    await expect(agentPage).toHaveURL("/");
    await expect(
      agentPage.getByRole("heading", { name: /dashboard/i })
    ).toBeVisible();

    const response = await agentPage.request.get("/api/users");
    expect(response.status()).toBe(403);

    await agentPage.context().close();
  });

  test("should sign an agent out when an admin changes their password, but not for other edits", async ({
    page,
    browser,
  }) => {
    const agent = await createAgent(page.request);
    const agentPage = await openAgentSession(browser, agent);

    // An edit without a password keeps the session
    const newName = `${agent.name} renamed`;
    await openEditDialog(page, agent.name);
    await page.getByLabel(/^name$/i).fill(newName);
    await saveUser(page);

    await agentPage.reload();
    await expect(agentPage).toHaveURL("/");
    await expect(agentPage.getByText(newName)).toBeVisible();

    // A new password ends it
    const newPassword = `${agent.password}-changed`;
    await openEditDialog(page, newName);
    await page.getByLabel(/^password$/i).fill(newPassword);
    await saveUser(page);

    await agentPage.reload();
    await expectLoginPage(agentPage);

    expect(await attemptLogin(agentPage, agent)).toBe(401);
    await expect(agentPage.getByRole("alert")).toBeVisible();
    await expectLoginPage(agentPage);

    await login(agentPage, { email: agent.email, password: newPassword });
    await expect(agentPage).toHaveURL("/");

    // The admin who made the change is still signed in
    await page.reload();
    await expect(page).toHaveURL("/users");

    await agentPage.context().close();
  });

  test("should end a deleted agent's session and unassign their tickets", async ({
    page,
    browser,
    request,
  }) => {
    test.slow();
    const agent = await createAgent(page.request);
    const ticket = await createTicket(request);
    await waitForOpen(page.request, ticket.id);
    const assigned = await page.request.patch(`/api/tickets/${ticket.id}`, {
      data: { assignedToId: agent.id },
    });
    expect(assigned.ok()).toBe(true);

    const agentPage = await openAgentSession(browser, agent);
    await agentPage.goto(`/tickets/${ticket.id}`);
    const assignee = agentPage
      .getByRole("combobox")
      .filter({ hasText: agent.name });
    await expect(assignee).toBeVisible();

    await page.goto("/users");
    await page.getByRole("button", { name: `Delete ${agent.name}` }).click();
    // The dialog closes before the request finishes, so wait for the response
    const deletion = page.waitForResponse(
      (resp) =>
        resp.url().endsWith(`/api/users/${agent.id}`) &&
        resp.request().method() === "DELETE"
    );
    await page.getByRole("button", { name: /^confirm$/i }).click();
    expect((await deletion).status()).toBe(200);

    await agentPage.reload();
    await expectLoginPage(agentPage);
    const response = await agentPage.request.get("/api/tickets");
    expect(response.status()).toBe(401);

    await page.goto(`/tickets/${ticket.id}`);
    await expect(
      page.getByRole("combobox").filter({ hasText: "Unassigned" })
    ).toBeVisible();

    await agentPage.context().close();
  });

  test("should not let a deleted agent sign in again", async ({
    page,
    browser,
  }) => {
    const agent = await createAgent(page.request);
    const deleted = await page.request.delete(`/api/users/${agent.id}`);
    expect(deleted.ok()).toBe(true);

    const context = await browser.newContext();
    const agentPage = await context.newPage();

    expect(
      await attemptLogin(agentPage, agent),
      "sign-in status for a deleted user"
    ).toBeGreaterThanOrEqual(400);
    await expectLoginPage(agentPage);

    await context.close();
  });
});
