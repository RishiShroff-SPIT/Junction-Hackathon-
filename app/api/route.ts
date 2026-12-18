import { api } from "../../api.mjs";
import { ensureDatabaseReady } from "../../lib/seed-db.mjs";

let cachedDb: any = null;

async function getLocalDb() {
  if (cachedDb) return cachedDb;
  const mod = (process as unknown as { getBuiltinModule?: (id: string) => any })
    .getBuiltinModule?.("node:sqlite");
  if (!mod?.DatabaseSync) {
    throw new Error("node:sqlite is unavailable in this Node runtime (requires Node >= 22.13).");
  }
  const dbPath =
    process.env.RELAY_DB ||
    (process.env.VERCEL ? "/tmp/partrelay.sqlite" : "partrelay.sqlite");
  const db = new mod.DatabaseSync(dbPath);
  db.exec("PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000;");
  cachedDb = {
    prepare(query: string) {
      const stmt = db.prepare(query);
      let args: unknown[] = [];
      return {
        bind(...a: unknown[]) {
          args = a;
          return this;
        },
        first() {
          return stmt.get(...(args as any[]));
        },
        run() {
          return { meta: stmt.run(...(args as any[])) };
        },
        all() {
          return { results: stmt.all(...(args as any[])) };
        },
      };
    },
    batch(statements: Array<{ all: () => unknown }>) {
      db.exec("BEGIN IMMEDIATE");
      try {
        const result = statements.map((x) => x.all());
        db.exec("COMMIT");
        return result;
      } catch (e) {
        db.exec("ROLLBACK");
        throw e;
      }
    },
  };
  return cachedDb;
}

export async function POST(request: Request) {
  const db = await getLocalDb();
  await ensureDatabaseReady(db, "local", { seedDemo: true });
  return api(request, db, "local");
}
