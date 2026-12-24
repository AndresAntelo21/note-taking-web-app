import { animate } from "motion/mini";
import { stagger } from "motion";
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const narrow = matchMedia("(max-width: 1024px)");
const running = new WeakMap();
function play(node, frames, duration = 0.2, delay = 0) {
  if (!node || !node.getClientRects().length) return;
  running.get(node)?.cancel();
  if (reduced.matches) return;
  const effect = animate(node, frames, {
    duration,
    delay,
    ease: [0.22, 1, 0.36, 1],
  });
  running.set(node, effect);
  effect.then(() => {
    if (running.get(node) === effect) {
      node.style.removeProperty("opacity");
      node.style.removeProperty("transform");
      running.delete(node);
    }
  });
}
export function reveal(node, kind = "panel") {
  const popup = kind === "dialog";
  const slide = kind === "editor" && narrow.matches;
  play(
    node,
    {
      opacity: [0, 1],
      transform: [
        popup
          ? "translateY(6px) scale(.98)"
          : slide
            ? "translateX(16px)"
            : kind === "toast"
              ? "translateY(10px)"
              : "translateY(4px)",
        "none",
      ],
    },
    popup ? 0.22 : 0.18,
  );
}
export function revealList() {
  const delay = stagger(0.022);
  document.querySelectorAll("#entries > button").forEach((el, i) => {
    if (i < 9)
      play(
        el,
        { opacity: [0, 1], transform: ["translateY(5px)", "none"] },
        0.18,
        delay(i, 9),
      );
  });
}
export function dismiss(node) {
  if (reduced.matches) {
    node.hidden = true;
    return;
  }
  play(node, { opacity: [1, 0], transform: ["none", "translateY(5px)"] }, 0.12);
  const effect = running.get(node);
  effect?.then(() => {
    if (!running.has(node)) node.hidden = true;
  });
}
reduced.addEventListener("change", () => {
  if (reduced.matches)
    document.getAnimations().forEach((a) => {
      if (running.has(a.effect?.target)) a.finish();
    });
});
