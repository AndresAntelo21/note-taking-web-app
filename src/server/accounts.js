import { betterAuth } from "better-auth";
import { getMigrations } from "better-auth/db/migration";
import nodemailer from "nodemailer";
import pg from "pg";
const { DATABASE_URL, POSTGRES_URL, BETTER_AUTH_SECRET } = process.env;
const postgres = DATABASE_URL || POSTGRES_URL;
const hosted = process.env.VERCEL === "1";
const local =
  !hosted && !postgres
    ? (await import("./sqlite.js")).openLocalDatabase()
    : null;
const secret = BETTER_AUTH_SECRET || local?.secret;
const db =
  local?.db ??
  (postgres && secret
    ? new pg.Pool({
        connectionString: postgres,
        max: 3,
        connectionTimeoutMillis: 5000,
      })
    : null);
const {
  GOOGLE_CLIENT_ID,
  GOOGLE_CLIENT_SECRET,
  SMTP_URL,
  MAIL_FROM,
  BETTER_AUTH_URL,
} = process.env;
export const googleEnabled = Boolean(GOOGLE_CLIENT_ID && GOOGLE_CLIENT_SECRET);
export const mailEnabled = Boolean(SMTP_URL && MAIL_FROM && BETTER_AUTH_URL);
const options = {
  database: db,
  secret,
  baseURL: BETTER_AUTH_URL ||
    (hosted && process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? "https://" + process.env.VERCEL_PROJECT_PRODUCTION_URL
      : undefined) || {
      allowedHosts: ["localhost:4321", "127.0.0.1:4321"],
      protocol: "http",
    },
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    revokeSessionsOnPasswordReset: true,
    ...(mailEnabled
      ? {
          sendResetPassword: async ({ user, url }) => {
            await nodemailer.createTransport(SMTP_URL).sendMail({
              from: MAIL_FROM,
              to: user.email,
              subject: "Reset your Notes password",
              text: "Choose a new password for Notes: " + url,
            });
          },
        }
      : {}),
  },
  socialProviders: googleEnabled
    ? {
        google: {
          clientId: GOOGLE_CLIENT_ID,
          clientSecret: GOOGLE_CLIENT_SECRET,
        },
      }
    : {},
};

async function initialize() {
  if (!db) return null;
  const migration = await getMigrations(options);
  await migration.runMigrations();
  const create =
    'CREATE TABLE IF NOT EXISTS notebooks (owner TEXT PRIMARY KEY REFERENCES "user"(id) ON DELETE CASCADE, version INTEGER NOT NULL, data TEXT NOT NULL)';
  if (postgres) await db.query(create);
  else db.exec(create);
  return betterAuth(options);
}
export const auth = await initialize();
export async function notebook(owner) {
  const row = postgres
    ? (
        await db.query("SELECT version,data FROM notebooks WHERE owner=$1", [
          owner,
        ])
      ).rows[0]
    : db.prepare("SELECT version,data FROM notebooks WHERE owner=?").get(owner);
  return row
    ? { version: row.version, ...JSON.parse(row.data) }
    : { version: 0, notes: [], theme: "light", font: "Inter" };
}
export async function saveNotebook(owner, version, data) {
  const insert =
    "INSERT INTO notebooks (owner,version,data) VALUES ($1,1,$2) ON CONFLICT(owner) DO NOTHING";
  const update =
    "UPDATE notebooks SET data=$2, version=version+1 WHERE owner=$1 AND version=$3";
  const sql = version === 0 ? insert : update;
  if (postgres)
    return (
      await db.query(
        sql,
        version === 0 ? [owner, data] : [owner, data, version],
      )
    ).rowCount;
  return db
    .prepare(sql)
    .run(
      version === 0
        ? { $1: owner, $2: data }
        : { $1: owner, $2: data, $3: version },
    ).changes;
}
