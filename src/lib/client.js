export const sessionKey = "notes-active";
export async function account(mode, email, password) {
  const key = "notes-user:" + email.toLowerCase();
  const user = JSON.parse(localStorage.getItem(key));
  if (mode === "signup" && user) throw new Error("This email is already registered on this device.");
  const salt = user?.salt ?? crypto.randomUUID();
  const encoder = new TextEncoder();
  const material = await crypto.subtle.importKey("raw", encoder.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({
    name: "PBKDF2", hash: "SHA-256", salt: encoder.encode(salt), iterations: 600000,
  }, material, 256);
  const hash = btoa(String.fromCharCode(...new Uint8Array(bits)));
  if (mode === "signup") {
    localStorage.setItem(key, JSON.stringify({ salt, hash }));
  } else if (user?.hash !== hash) {
    throw new Error("Incorrect email or password.");
  }
  localStorage.setItem(sessionKey, salt);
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
