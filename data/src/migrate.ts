// Applies data/migrations/*.sql in order, then rebuilds the guarded source views.
// Usage: npm run migrate   (DATABASE_URL from env or data/.env)
import { connect, migrate, refreshSourceViews } from "./db.ts";

const client = await connect();
try {
  for (const r of await migrate(client)) console.log(`${r.action.padEnd(9)} ${r.file}`);
  for (const line of await refreshSourceViews(client)) console.log(`view      ${line}`);
} finally {
  await client.end();
}
