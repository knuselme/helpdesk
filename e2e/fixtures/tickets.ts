import { randomUUID } from "node:crypto";
import { expect, type APIRequestContext } from "@playwright/test";

/**
 * Creates a ticket via the inbound email webhook. The ticket still has queued
 * background jobs; use `waitForOpen` before changing it.
 */
export async function createTicket(request: APIRequestContext) {
  const id = randomUUID().slice(0, 8);
  const senderEmail = `customer-${id}@example.com`;
  const subject = `E2E ticket ${id}`;

  const response = await request.post("/api/webhooks/inbound-email", {
    headers: { "x-webhook-secret": process.env.WEBHOOK_SECRET! },
    multipart: {
      from: `Customer ${id} <${senderEmail}>`,
      subject,
      text: `Please help with ${id}`,
    },
  });
  expect(response.status()).toBe(201);
  const { ticket } = await response.json();

  return { id: ticket.id as number, subject, senderEmail };
}

/**
 * Waits for the auto-resolve worker to hand the ticket over to agents. The
 * worker overwrites status, assignee and AI draft, so changes made before this
 * can be lost. It takes one job every few seconds, so a backlog from parallel
 * tests can take a while: callers should use `test.slow()`.
 */
export async function waitForOpen(
  signedInRequest: APIRequestContext,
  ticketId: number
) {
  await expect
    .poll(
      async () => {
        const response = await signedInRequest.get(`/api/tickets/${ticketId}`);
        return (await response.json()).status;
      },
      { timeout: 120_000, intervals: [500, 1000, 2000] }
    )
    .toBe("open");
}
