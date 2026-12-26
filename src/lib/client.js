export const sessionKey = "notes-active";
export async function account(mode, email, password) {
  const key = "notes-user:" + email.toLowerCase();
  const user = JSON.parse(localStorage.getItem(key));
  if (mode === "signup" && user)
    throw new Error("This email is already registered on this device.");
  const salt = user?.salt ?? crypto.randomUUID();
  const hash = await derivePassword(password, salt);
  if (mode === "signup") {
    localStorage.setItem(key, JSON.stringify({ salt, hash }));
  } else if (user?.hash !== hash) {
    throw new Error("Incorrect email or password.");
  }
  localStorage.setItem(sessionKey, user?.id ?? salt);
}

async function derivePassword(password, salt) {
  const encoder = new TextEncoder();
  const material = await crypto.subtle.importKey(
    "raw",
    encoder.encode(password),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const bits = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      hash: "SHA-256",
      salt: encoder.encode(salt),
      iterations: 600000,
    },
    material,
    256,
  );
  return btoa(String.fromCharCode(...new Uint8Array(bits)));
}

export async function changePassword(current, next, confirmation) {
  if (next.length < 8) throw new Error("Use at least 8 characters.");
  if (next !== confirmation) throw new Error("Passwords do not match.");
  const id = localStorage.getItem(sessionKey);
  for (const key of Object.keys(localStorage)) {
    if (!key.startsWith("notes-user:")) continue;
    const original = localStorage.getItem(key);
    const user = JSON.parse(original);
    if (!id || (user.id ?? user.salt) !== id) continue;
    if ((await derivePassword(current, user.salt)) !== user.hash)
      throw new Error("Incorrect current password.");
    const salt = crypto.randomUUID();
    const hash = await derivePassword(next, salt);
    if (
      localStorage.getItem(key) !== original ||
      localStorage.getItem(sessionKey) !== id
    )
      throw new Error("Profile changed. Please sign in again.");
    // Existing profiles use their first salt as their permanent notebook ID.
    localStorage.setItem(key, JSON.stringify({ id, salt, hash }));
    return;
  }
  throw new Error("Please sign in again.");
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
