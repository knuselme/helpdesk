import { Client } from "pg";

/**
 * Direct access to the test database, for state the app offers no way to set up
 * or observe. Refuses to run against a database not named "*_test".
 */
async function query(sql: string, params: unknown[]) {
  const url = process.env.DATABASE_URL!;
  if (!new URL(url).pathname.endsWith("_test")) {
    throw new Error('DATABASE_URL must point to a database ending in "_test"');
  }

  const client = new Client({ connectionString: url });
  await client.connect();
  try {
    // Check where we actually ended up, not just what the URL says
    const { rows } = await client.query("SELECT current_database() AS name");
    if (!rows[0].name.endsWith("_test")) {
      throw new Error(`Refusing to query database "${rows[0].name}"`);
    }
    return await client.query(sql, params);
  } finally {
    await client.end();
  }
}

/** Stands in for the AI worker, which has no OpenAI key in tests. */
export async function setAiDraft(ticketId: number, draft: string) {
  const { rowCount } = await query(
    'UPDATE ticket SET "aiDraft" = $1 WHERE id = $2',
    [draft, ticketId]
  );
  if (rowCount !== 1) throw new Error(`Ticket ${ticketId} not found`);
}

/** Bodies of the emails queued for a recipient, whether or not delivery worked. */
export async function queuedEmailBodies(to: string): Promise<string[]> {
  const { rows } = await query(
    "SELECT data->>'body' AS body FROM pgboss.job WHERE name = 'send-email' AND data->>'to' = $1",
    [to]
  );
  return rows.map((row) => row.body);
}
