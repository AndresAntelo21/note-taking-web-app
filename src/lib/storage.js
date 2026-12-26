import { sessionKey } from "./client.js";

export function notebookKey() {
  const owner = localStorage.getItem(sessionKey);
  if (!owner) throw new Error("Missing local profile");
  return "notes-v1:" + owner;
}

export function loadNotebook(storageKey, { notes, theme, font }) {
  const raw = localStorage.getItem(storageKey);
  if (raw !== null) {
    const saved = JSON.parse(raw);
    if (
      !Array.isArray(saved?.notes) ||
      !saved.notes.every(
        (n) =>
          n &&
          typeof n.title === "string" &&
          typeof n.content === "string" &&
          typeof n.isArchived === "boolean" &&
          typeof n.lastEdited === "string" &&
          Number.isFinite(Date.parse(n.lastEdited)) &&
          Array.isArray(n.tags) &&
          n.tags.every((t) => typeof t === "string"),
      )
    )
      throw new Error("Invalid notes");
    notes = saved.notes;
    if (["light", "dark", "system"].includes(saved.theme)) theme = saved.theme;
    if (["Inter", "NotoSerif", "SourceCodePro"].includes(saved.font))
      font = saved.font;
  }
  return { notes, theme, font };
}

export function saveNotebook(storageKey, notebook) {
  if (!storageKey || notebookKey() !== storageKey)
    throw new Error("Local profile changed");
  localStorage.setItem(storageKey, JSON.stringify(notebook));
}
