export const escape = (s) =>
  s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
export const icon = (name) => '<i class="' + name + '"></i>';
export const date = (n) =>
  new Date(n.lastEdited)
    .toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    })
    .replace("Sept", "Sep");
export function row(id, label, active, attr = "data-go", value = id) {
  return `<button aria-current="${active}" ${attr}="${escape(value)}" class="row ${active ? "active" : ""}">${icon(id)}${escape(label)}${active ? icon("chevron-right") : ""}</button>`;
}
