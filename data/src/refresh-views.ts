// Rebuilds the guarded views over Medusa, the dice-roll table and the waitlist.
// Run after Medusa, A2 (dice roll) or A4 (waitlist) migrations land in the same database.
import { connect, refreshSourceViews } from "./db.ts";

const client = await connect();
try {
  for (const line of await refreshSourceViews(client)) console.log(line);
} finally {
  await client.end();
}
