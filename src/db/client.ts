import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { getCloudflareContext } from "@opennextjs/cloudflare";

declare global {
  interface CloudflareEnv {
    HYPERDRIVE?: {
      connectionString: string;
    };
  }
}

export type SqlClient = ReturnType<typeof postgres>;
export type DbClient = ReturnType<typeof drizzle>;

export type DatabaseSession = Readonly<{
  db: DbClient;
  sql: SqlClient;
  runtime: "cloudflare" | "local";
}>;

type ToxinmapDatabaseGlobals = typeof globalThis & {
  __toxinmapLocalDatabaseSession?: DatabaseSession;
};

const cloudflareRequestSessions = new WeakMap<object, DatabaseSession>();

function getCloudflareRequestContext() {
  try {
    return getCloudflareContext({ async: false });
  } catch {
    return null;
  }
}

function createDatabaseSession(
  connectionString: string,
  runtime: DatabaseSession["runtime"],
): DatabaseSession {
  const sql = postgres(
    connectionString,
    runtime === "cloudflare"
      ? {
          max: 5,
          connect_timeout: 10,
          fetch_types: false,
        }
      : {
          max: 4,
          idle_timeout: 20,
          connect_timeout: 10,
          prepare: false,
        },
  );

  return {
    db: drizzle(sql),
    sql,
    runtime,
  };
}

export function isCloudflareRequest() {
  return Boolean(getCloudflareRequestContext());
}

export function getDatabaseSession(): DatabaseSession | null {
  const cloudflareContext = getCloudflareRequestContext();
  if (cloudflareContext) {
    const connectionString = cloudflareContext.env.HYPERDRIVE?.connectionString;
    if (!connectionString) {
      return null;
    }

    const requestKey = cloudflareContext as object;
    const existing = cloudflareRequestSessions.get(requestKey);
    if (existing) {
      return existing;
    }

    const session = createDatabaseSession(connectionString, "cloudflare");
    cloudflareRequestSessions.set(requestKey, session);
    return session;
  }

  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    return null;
  }

  const globals = globalThis as ToxinmapDatabaseGlobals;
  if (!globals.__toxinmapLocalDatabaseSession) {
    globals.__toxinmapLocalDatabaseSession = createDatabaseSession(connectionString, "local");
  }

  return globals.__toxinmapLocalDatabaseSession;
}

export function getDb() {
  return getDatabaseSession()?.db ?? null;
}

export function getSql() {
  return getDatabaseSession()?.sql ?? null;
}

export function isDatabaseConfigured() {
  return Boolean(getDatabaseSession());
}

export async function closeDbConnection() {
  const globals = globalThis as ToxinmapDatabaseGlobals;
  const session = globals.__toxinmapLocalDatabaseSession;
  if (!session) {
    return;
  }

  await session.sql.end({ timeout: 5 });
  globals.__toxinmapLocalDatabaseSession = undefined;
}
