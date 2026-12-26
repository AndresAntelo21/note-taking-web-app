import { auth, saveNotebook } from "../../server/accounts.js";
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
  if (!auth) return new Response(null, { status: 503 });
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
  const saved = await saveNotebook(owner, version, data);
  return new Response(null, { status: saved ? 204 : 409 });
}
