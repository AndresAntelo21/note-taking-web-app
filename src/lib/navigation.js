export function bindNavigation(body, { dirty, confirmDiscard, navigate }) {
  body.addEventListener("click", (e) => {
    const button = e.target.closest("button");
    if (!button || button.closest("dialog")) return;
    const b = button.dataset;
    if (
      !button.matches(
        "#create,.inline-create,[data-go],[data-tag],[data-note],[data-setting],[data-back],[data-action]",
      )
    )
      return;
    if (dirty()) return confirmDiscard(() => navigate(button, b));
    navigate(button, b);
  });
}
