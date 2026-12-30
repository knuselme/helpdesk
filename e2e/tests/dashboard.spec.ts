import { test, expect } from "@playwright/test";
import { loginAsAdmin } from "../fixtures/auth";
import { createTicket, waitForOpen } from "../fixtures/tickets";

test.describe("Dashboard", () => {
  // Component tests can't cover this: the figures come from a SQL function that
  // only exists if the migrations created it
  test("should show figures from the database", async ({ page, request }) => {
    test.slow();
    await loginAsAdmin(page);
    // The figures leave out tickets the AI is still working on
    const ticket = await createTicket(request);
    await waitForOpen(page.request, ticket.id);

    await page.reload();

    // Other tests add tickets in parallel, so only require a non-zero total
    const totalCard = page
      .locator('[data-slot="card"]')
      .filter({ hasText: "Total Tickets" });
    await expect(totalCard.getByRole("paragraph")).toHaveText(/^[1-9]\d*$/);
    await expect(page.getByRole("alert")).toHaveCount(0);
  });
});
