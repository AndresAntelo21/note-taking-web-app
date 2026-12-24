import { auth, db } from "../../server/accounts.js";
const valid = (n) =>
  n &&
  typeof n.title === "string" &&
  n.title.trim() &&
  typeof n.content === "string" &&
  Array.isArray(n.tags) &&
  n.tags.every((t) => typeof t === "string") &&
  typeof n.isArchived === "boolean" &&
  typeof n.lastEdited === "string" &&
  Number.isFinite(Date.parse(n.lastEdited));
export async function PUT({ request }) {
  if (!request.headers.get("content-type")?.startsWith("application/json"))
    return new Response(null, { status: 415 });
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session) return new Response(null, { status: 401 });
  const { owner, version, notes, theme, font } =
    (await request.json().catch(() => null)) || {};
  if (owner !== session.user.id) return new Response(null, { status: 403 });
  if (
    !Number.isSafeInteger(version) ||
    version < 0 ||
    !Array.isArray(notes) ||
    !notes.every(valid) ||
    !["light", "dark", "system"].includes(theme) ||
    !["Inter", "NotoSerif", "SourceCodePro"].includes(font)
  )
    return new Response(null, { status: 400 });
  const data = JSON.stringify({ notes, theme, font });
  const result =
    version === 0
      ? db
          .prepare("INSERT OR IGNORE INTO notebooks VALUES(?,1,?)")
          .run(owner, data)
      : db
          .prepare(
            "UPDATE notebooks SET data=?, version=version+1 WHERE owner=? AND version=?",
          )
          .run(data, owner, version);
  return new Response(null, { status: result.changes ? 204 : 409 });
}
