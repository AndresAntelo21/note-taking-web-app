import { DatabaseSync } from "node:sqlite";
import { randomBytes } from "node:crypto";
import { mkdirSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

export function openLocalDatabase() {
  const dir = process.env.NOTES_DATA_DIR || join(homedir(), ".notes-astro");
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  const key = join(dir, "session.key");
  if (!existsSync(key))
    writeFileSync(key, randomBytes(48).toString("hex"), {
      flag: "wx",
      mode: 0o600,
    });
  const db = new DatabaseSync(join(dir, "notes.sqlite"));
  db.exec("PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000;");
  return { db, secret: readFileSync(key, "utf8") };
}
