import { test, expect } from "@playwright/test";
import { loginAsAdmin } from "../fixtures/auth";
import { queuedEmailBodies, setAiDraft } from "../fixtures/db";
import { createTicket, waitForOpen } from "../fixtures/tickets";

test.describe("AI draft reply", () => {
  test("should send nothing until the agent sends the draft, then discard it", async ({
    page,
    request,
  }) => {
    test.slow();
    await loginAsAdmin(page);
    const ticket = await createTicket(request);
    await waitForOpen(page.request, ticket.id);
    const draft = `AI suggested answer for ticket ${ticket.id}`;
    await setAiDraft(ticket.id, draft);

    const replyBox = page.getByPlaceholder(/type your reply/i);
    const notice = page.getByText(/drafted by AI and has not been sent/i);

    await page.goto(`/tickets/${ticket.id}`);
    await expect(replyBox).toHaveValue(draft);
    await expect(notice).toBeVisible();
    await expect(page.getByText("No replies yet")).toBeVisible();

    // Viewing the draft neither sends nor consumes it
    await page.reload();
    await expect(replyBox).toHaveValue(draft);
    await expect(page.getByText("No replies yet")).toBeVisible();
    expect(await queuedEmailBodies(ticket.senderEmail)).toEqual([]);

    const sent = `Reviewed by an agent, ticket ${ticket.id}`;
    await replyBox.fill(sent);
    await page.getByRole("button", { name: /send reply/i }).click();
    await expect(page.getByRole("paragraph").filter({ hasText: sent })).toBeVisible();
    await expect(replyBox).toHaveValue("");

    await page.reload();
    await expect(page.getByRole("paragraph").filter({ hasText: sent })).toHaveCount(1);
    await expect(replyBox).toHaveValue("");
    await expect(notice).toBeHidden();
    await expect(page.getByText(draft)).toHaveCount(0);
    expect(await queuedEmailBodies(ticket.senderEmail)).toEqual([sent]);
  });
});
