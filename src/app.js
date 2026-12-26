import { reveal, revealList, dismiss } from "./motion.js";
import { account, bindPasswords } from "./client.js";
import seed from "./data.json";
const $ = (s) => document.querySelector(s);
const body = document.body,
  search = $("input[type=search]"),
  editor = $("#editor"),
  prefs = $("#preferences"),
  dialog = $("dialog");
const title = $("#title"),
  tags = $("#tags"),
  content = $("#content");
const escape = (s) =>
  s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const icon = (name) => '<i class="' + name + '"></i>';
const date = (n) =>
  new Date(n.lastEdited)
    .toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    })
    .replace("Sept", "Sep");
let notes = seed.notes,
  theme = "light",
  font = "Inter",
  mode = "home",
  tag = "",
  current,
  setting = "color",
  timer;
const owner = body.dataset.owner;
let version = 0,
  writes = Promise.resolve(),
  pending = 0,
  failed = false;
function notify(text) {
  const toast = $("#toast");
  toast.toggleAttribute("data-archived", text === "Note archived.");
  $("#toast span").textContent = text;
  const jump = $("#jump");
  jump.hidden = !["Note archived.", "Note restored to All Notes."].includes(
    text,
  );
  jump.textContent = text === "Note archived." ? "Archived Notes" : "All Notes";
  jump.dataset.go = text === "Note archived." ? "archive" : "home";
  jump.onclick = () => (toast.hidden = true);
  $("#dismiss").onclick = () => (toast.hidden = true);
  toast.hidden = false;
  reveal(toast, "toast");
  clearTimeout(timer);
  timer = setTimeout(() => dismiss(toast), 3500);
}
try {
  const saved = JSON.parse(
    owner ? $("#initial").textContent : localStorage.getItem("notes-v1"),
  );
  version = saved?.version ?? 0;
  if (saved) ({ notes, theme, font } = saved);
} catch {
  notify("Unable to read saved notes.");
}
function persist(message) {
  if (owner) {
    const snapshot = structuredClone({ notes, theme, font });
    pending++;
    writes = writes
      .then(async () => {
        if (failed) return;
        const response = await fetch("/api/notebook", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...snapshot, owner, version }),
        });
        if (!response.ok)
          throw new Error(
            response.status === 409
              ? "Another tab changed these notes. Copy your edits before reloading."
              : "Could not save. Copy your edits before reloading.",
          );
        version++;
        notify(message);
      })
      .catch((error) => {
        failed = true;
        notify(error.message);
        clearTimeout(timer);
      })
      .finally(() => pending--);
    return;
  }
  try {
    localStorage.setItem("notes-v1", JSON.stringify({ notes, theme, font }));
    notify(message);
  } catch {
    notify("Storage unavailable. Changes will only last until reload.");
  }
}
const systemTheme = matchMedia("(prefers-color-scheme: dark)");
systemTheme.addEventListener("change", apply);
function apply() {
  body.dataset.theme =
    theme === "system" ? (systemTheme.matches ? "dark" : "light") : theme;
  body.style.setProperty("--font", font);
}
apply();
const options = {
  color: [
    ["light", "sun", "Light Mode", "Pick a clean and classic light theme"],
    ["dark", "moon", "Dark Mode", "Select a sleek and modern dark theme"],
    ["system", "system-theme", "System", "Adapts to your device’s theme"],
  ],
  font: [
    [
      "Inter",
      "font-sans-serif",
      "Sans-serif",
      "Clean and modern, easy to read.",
    ],
    [
      "NotoSerif",
      "font-serif",
      "Serif",
      "Classic and elegant for a timeless feel.",
    ],
    [
      "SourceCodePro",
      "font-monospace",
      "Monospace",
      "Code-like, great for a technical vibe.",
    ],
  ],
};
function preferences() {
  if (setting === "password") {
    prefs.innerHTML =
      '<button type="button" class="mobile" data-back>' +
      icon("arrow-left") +
      'Settings</button><h2>Change Password</h2><div class="password-fields">' +
      ["Old Password", "New Password", "Confirm New Password"]
        .map(
          (text, i) =>
            "<label>" +
            text +
            '<span class="secret"><input type="password" required minlength="8" autocomplete="' +
            (i ? "new-password" : "current-password") +
            '" name="pw' +
            i +
            '"><button type="button" data-eye aria-label="Show password">' +
            icon("show-password") +
            "</button></span>" +
            (i === 1
              ? "<small>" + icon("info") + "At least 8 characters</small>"
              : "") +
            "</label>",
        )
        .join("") +
      '<p role="alert"></p><button class="primary">Save Password</button></div>';
    bindPasswords(prefs);
    return;
  }
  const name = setting === "color" ? "Color" : "Font";
  prefs.innerHTML =
    '<button type="button" class="mobile" data-back>' +
    icon("arrow-left") +
    "Settings</button><h2>" +
    name +
    " Theme</h2><p>Choose your " +
    name.toLowerCase() +
    " theme:</p>" +
    options[setting]
      .map(
        ([value, id, label, desc]) =>
          `<label><b>${icon(id)}</b><span><strong>${label}</strong>${desc}</span><input type="radio" name="choice" value="${value}" ${value === (setting === "color" ? theme : font) ? "checked" : ""}></label>`,
      )
      .join("") +
    '<button class="primary">Apply Changes</button>';
}
prefs.onsubmit = async (e) => {
  e.preventDefault();
  if (setting === "password") {
    const fields = new FormData(prefs);
    const alert = prefs.querySelector("[role=alert]");
    if (fields.get("pw1") !== fields.get("pw2")) {
      alert.textContent = "Passwords do not match.";
      return;
    }
    try {
      await account("change-password", {
        currentPassword: fields.get("pw0"),
        newPassword: fields.get("pw1"),
        revokeOtherSessions: true,
      });
      preferences();
      notify("Password changed successfully!");
    } catch (error) {
      alert.textContent = error.message;
    }
    return;
  }
  if (setting === "color") theme = prefs.elements.choice.value;
  else font = prefs.elements.choice.value;
  apply();
  persist("Settings updated successfully!");
};
function row(id, label, active, attr = "data-go", value = id) {
  return `<button ${attr}="${escape(value)}" class="row ${active ? "active" : ""}">${icon(id)}${escape(label)}${active ? icon("chevron-right") : ""}</button>`;
}
function visible() {
  const q = search.value.trim().toLowerCase();
  return notes.filter((n) =>
    mode === "search"
      ? [n.title, n.content, ...n.tags].some((v) => v.toLowerCase().includes(q))
      : mode === "tag"
        ? n.tags.includes(tag)
        : n.isArchived === (mode === "archive"),
  );
}
function render() {
  const settings = mode === "settings",
    browsing = mode === "tags";
  body.dataset.mode = mode;
  const labels = {
    home: "All Notes",
    archive: "Archived Notes",
    settings: "Settings",
    tags: "Tags",
    tag: "Notes Tagged: " + tag,
    search: search.value ? "Showing results for: " + search.value : "Search",
  };
  const heading = $("h1");
  heading.textContent = labels[mode];
  if (mode === "tag" || (mode === "search" && search.value)) {
    const prefix = document.createElement("span");
    prefix.textContent =
      mode === "tag" ? "Notes Tagged: " : "Showing results for: ";
    heading.replaceChildren(prefix, mode === "tag" ? tag : search.value);
  }
  document.title = labels[mode] + " | Notes";
  const tagRows = [...new Set(notes.flatMap((n) => n.tags))]
    .sort()
    .map((t) => row("tag", t, mode === "tag" && tag === t, "data-tag", t))
    .join("");
  $("#side").innerHTML =
    row("home", "All Notes", mode === "home") +
    row("archive", "Archived Notes", mode === "archive") +
    "<hr><h3>Tags</h3>" +
    tagRows;
  document
    .querySelectorAll("nav button")
    .forEach((b) =>
      b.classList.toggle("active", b.dataset.go === (browsing ? "tag" : mode)),
    );
  $("#create").hidden = settings;
  prefs.hidden = !settings;
  editor.hidden =
    settings || !current || (browsing && !body.classList.contains("detail"));
  $("#actions").innerHTML = $("#tools").innerHTML = "";
  if (settings) {
    $("#entries").innerHTML =
      row("sun", "Color Theme", setting === "color", "data-setting", "color") +
      row("font", "Font Theme", setting === "font", "data-setting", "font") +
      (owner
        ? row(
            "lock",
            "Change Password",
            setting === "password",
            "data-setting",
            "password",
          ) +
          "<hr>" +
          row("logout", "Logout", false, "data-account", "logout")
        : body.hasAttribute("data-guest-only")
          ? "<hr><p>Guest mode · Notes are saved in this browser.</p>"
          : "<hr>" +
            row("lock", "Login", false, "data-account", "login") +
            row("plus", "Sign Up", false, "data-account", "signup"));
    preferences();
    return;
  }
  if (browsing && !body.classList.contains("detail")) {
    $("#entries").innerHTML = tagRows;
    return;
  }
  const description =
    mode === "archive"
      ? "All your archived notes are stored here. You can restore or delete them anytime."
      : mode === "tag"
        ? "All notes with the “" + escape(tag) + "” tag are shown here."
        : mode === "search" && search.value
          ? "All notes matching “" +
            escape(search.value) +
            "” are displayed below."
          : "";
  const empty =
    mode === "archive"
      ? "No notes have been archived yet. Move notes here for safekeeping, or create a new note."
      : mode === "search"
        ? "No notes match your search. Try a different keyword or create a new note."
        : "You don’t have any notes yet. Start a new note to capture your thoughts and ideas.";
  const draft = current && !notes.includes(current);
  $("#entries").innerHTML =
    (draft
      ? '<div class="draft card selected"><strong>Untitled Note</strong></div>'
      : "") +
    (!draft && description ? "<p>" + description + "</p>" : "") +
    (visible()
      .map(
        (n) =>
          `<button class="card ${current === n ? "selected" : ""}" data-note="${notes.indexOf(n)}"><strong>${escape(n.title)}</strong>${n.tags.length ? "<span>" + n.tags.map((t) => "<small>" + escape(t) + "</small>").join("") + "</span>" : ""}<time>${date(n)}</time></button>`,
      )
      .join("") ||
      (draft
        ? ""
        : '<p class="empty">' +
          empty.replace(
            "create a new note",
            '<button class="inline-create">create a new note</button>',
          ) +
          "</p>"));
  if (!current) return;
  content.scrollTop = 0;
  title.value = current.title;
  title.setCustomValidity("");
  tags.value = current.tags.join(", ");
  content.value = current.content;
  content.setCustomValidity("");
  $("#status").hidden = !current.isArchived;
  $("#editor time").textContent = current.lastEdited
    ? date(current)
    : "Not yet saved";
  if (!notes.includes(current)) return;
  const action = current.isArchived ? "restore" : "archive";
  for (const id of [action, "delete"]) {
    const name = id[0].toUpperCase() + id.slice(1) + " Note";
    $("#actions").innerHTML +=
      '<button data-action="' + id + '">' + icon(id) + name + "</button>";
    $("#tools").innerHTML =
      '<button type="button" data-action="' +
      id +
      '" aria-label="' +
      name +
      '">' +
      icon(id) +
      "</button>" +
      $("#tools").innerHTML;
  }
}
function dirty() {
  return (
    current &&
    !editor.hidden &&
    (title.value !== current.title ||
      tags.value !== current.tags.join(", ") ||
      content.value !== current.content)
  );
}
function confirmDiscard(proceed) {
  $("#badge").innerHTML = icon("info");
  $("dialog h2").textContent = "Discard changes?";
  $("dialog p").textContent =
    "Your changes haven’t been saved. If you leave this note, you’ll lose your edits.";
  $("#confirm").textContent = "Discard Changes";
  $("#confirm").className = "danger";
  dialog.returnValue = "";
  dialog.onclose = () => {
    if (dialog.returnValue === "ok") proceed();
  };
  dialog.showModal();
  reveal(dialog, "dialog");
}
function go(next, selectedTag = "") {
  const changed =
    mode !== next || tag !== selectedTag || body.classList.contains("detail");
  mode = next;
  tag = selectedTag;
  if (mode !== "search") search.value = "";
  body.classList.remove("detail");
  current = visible()[0];
  render();
  $("#list").scrollTop = 0;
  $("#entries").scrollTop = 0;
  $("main").scrollTop = 0;
  if (changed) {
    revealList();
    reveal(settingsPanel());
  }
}
function settingsPanel() {
  return mode === "settings" ? prefs : editor;
}
let lastQuery = "";
search.oninput = () => {
  const query = search.value;
  const applySearch = () => {
    search.value = query;
    lastQuery = query;
    go("search");
    search.focus();
  };
  if (!dirty()) return applySearch();
  search.value = mode === "search" ? lastQuery : "";
  confirmDiscard(applySearch);
};
function openNote(n) {
  current = n;
  body.classList.add("detail");
  render();
  reveal(editor, "editor");
  if (!notes.includes(n)) title.focus();
  else editor.focus({ preventScroll: true });
}
function createNote() {
  openNote({
    title: "",
    content: "",
    tags: tag ? [tag] : [],
    isArchived: false,
  });
}
editor.onreset = (e) => {
  e.preventDefault();
  if (dirty()) return confirmDiscard(() => go(mode, tag));
  go(mode, tag);
};
title.oninput = () => {
  title.setCustomValidity(title.value.trim() ? "" : "Enter a title.");
  const draft = $(".draft strong");
  if (draft) draft.textContent = title.value.trim() || "Untitled Note";
};
title.onkeydown = (e) => {
  if (e.key === "Enter" && !e.isComposing) {
    e.preventDefault();
    tags.focus();
  }
};
content.oninput = () =>
  content.setCustomValidity(content.value.trim() ? "" : "Enter note content.");
function showSavedNote(note) {
  const keepOpen =
    body.classList.contains("detail") &&
    matchMedia("(max-width:1024px)").matches;
  go(note.isArchived ? "archive" : "home");
  if (keepOpen || current !== note) openNote(note);
}
editor.onsubmit = (e) => {
  e.preventDefault();
  Object.assign(current, {
    title: title.value.trim(),
    content: content.value,
    tags: [
      ...new Set(
        tags.value
          .split(/[,\n]/)
          .map((t) => t.trim())
          .filter(Boolean),
      ),
    ],
    lastEdited: new Date().toISOString(),
  });
  notes = [current, ...notes.filter((n) => n !== current)];
  persist("Note saved successfully!");
  showSavedNote(current);
};
function action(id) {
  if (id === "restore") {
    current.isArchived = false;
    persist("Note restored to All Notes.");
    go(mode, tag);
    return;
  }
  const del = id === "delete";
  $("#badge").innerHTML = icon(id);
  $("dialog h2").textContent = $("#confirm").textContent = del
    ? "Delete Note"
    : "Archive Note";
  $("#confirm").className = del ? "danger" : "primary";
  $("dialog p").textContent = del
    ? "Are you sure you want to permanently delete this note? This action cannot be undone."
    : "Are you sure you want to archive this note? You can find it in the Archived Notes section and restore it anytime.";
  dialog.dataset.action = id;
  dialog.returnValue = "";
  dialog.onclose = () => {
    delete dialog.dataset.action;
    if (dialog.returnValue !== "ok") return;
    if (del) notes = notes.filter((n) => n !== current);
    else current.isArchived = true;
    persist(del ? "Note permanently deleted." : "Note archived.");
    if (del) go(mode, tag);
    else showSavedNote(current);
  };
  dialog.showModal();
  reveal(dialog, "dialog");
}
body.addEventListener("click", (e) => {
  const button = e.target.closest("button");
  if (!button || button.closest("dialog")) return;
  const b = button.dataset;
  if (
    !button.matches(
      "#create,.inline-create,[data-go],[data-tag],[data-note],[data-account],[data-setting],[data-back],[data-action]",
    )
  )
    return;
  if (dirty()) return confirmDiscard(() => navigate(button, b));
  navigate(button, b);
});
function navigate(button, b) {
  if (button.matches("#create,.inline-create")) return createNote();
  if (b.account) {
    navigateAccount(b.account);
    return;
  }
  if (b.go) {
    go(b.go === "tag" ? "tags" : b.go);
    if (b.go === "search") search.focus();
  }
  if (b.tag) go("tag", b.tag);
  if (b.note) openNote(notes[+b.note]);
  if (b.setting) {
    setting = b.setting;
    body.classList.add("detail");
    render();
    reveal(prefs, "editor");
  }
  if (b.back !== undefined) {
    const previous = current;
    go(mode, tag);
    if (mode === "search" && notes.includes(previous)) {
      current = previous;
      render();
      const selected = $("#entries .selected");
      if (selected) selected.scrollIntoView({ block: "nearest" });
    }
  }
  if (b.action) {
    if (dirty()) render();
    action(b.action);
  }
}
async function navigateAccount(action) {
  if (action === "logout") {
    await writes;
    if (failed) return;
    try {
      await account("sign-out", {});
    } catch (error) {
      notify(error.message);
      return;
    }
    location.replace("/login");
    return;
  }
  location.assign("/" + action);
}
window.addEventListener("beforeunload", (event) => {
  if (pending || failed || dirty()) {
    event.preventDefault();
    event.returnValue = true;
  }
});
go("home");
revealList();
reveal(editor);
