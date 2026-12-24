export async function account(action, values) {
  const response = await fetch("/api/auth/" + action, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(values),
  });
  const result = await response.json().catch(() => null);
  if (!response.ok) throw new Error(result?.message || "Please try again.");
  return result;
}
export function bindPasswords(root) {
  root.querySelectorAll("[data-eye]").forEach((button) => {
    button.onclick = () => {
      const input = button.previousElementSibling;
      const show = input.type === "password";
      input.type = show ? "text" : "password";
      button.setAttribute(
        "aria-label",
        show ? "Hide password" : "Show password",
      );
      button.firstElementChild.className = show
        ? "hide-password"
        : "show-password";
    };
  });
}
