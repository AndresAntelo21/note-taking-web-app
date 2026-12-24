import { betterAuth } from "better-auth";
import { getMigrations } from "better-auth/db/migration";
import { DatabaseSync } from "node:sqlite";
import { randomBytes } from "node:crypto";
import { mkdirSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import nodemailer from "nodemailer";

const dir = process.env.NOTES_DATA_DIR || join(homedir(), ".notes-astro");
mkdirSync(dir, { recursive: true, mode: 0o700 });
const key = join(dir, "session.key");
if (!existsSync(key))
  writeFileSync(key, randomBytes(48).toString("hex"), {
    flag: "wx",
    mode: 0o600,
  });
export const db = new DatabaseSync(join(dir, "notes.sqlite"));
db.exec("PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000;");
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
  secret: readFileSync(key, "utf8"),
  baseURL: BETTER_AUTH_URL || {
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
            await nodemailer
              .createTransport(SMTP_URL)
              .sendMail({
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
const migration = await getMigrations(options);
await migration.runMigrations();
export const auth = betterAuth(options);
db.exec(
  "CREATE TABLE IF NOT EXISTS notebooks (owner TEXT PRIMARY KEY REFERENCES user(id) ON DELETE CASCADE, version INTEGER NOT NULL, data TEXT NOT NULL)",
);
export function notebook(owner) {
  const row = db
    .prepare("SELECT version,data FROM notebooks WHERE owner=?")
    .get(owner);
  return row
    ? { version: row.version, ...JSON.parse(row.data) }
    : { version: 0, notes: [], theme: "light", font: "Inter" };
}
