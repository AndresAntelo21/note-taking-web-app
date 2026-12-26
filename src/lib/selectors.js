export function filterNotes(notes, mode, tag, query) {
  const q = query.trim().toLowerCase();
  return notes.filter((n) =>
    mode === "search"
      ? [n.title, n.content, ...n.tags].some((v) => v.toLowerCase().includes(q))
      : mode === "tag"
        ? n.tags.includes(tag)
        : n.isArchived === (mode === "archive"),
  );
}
