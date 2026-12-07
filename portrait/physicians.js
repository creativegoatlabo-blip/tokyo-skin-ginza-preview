for (const sheet of document.querySelectorAll("[data-profile-sheet]")) {
  sheet.addEventListener("keydown", event => {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const control = event.key === "ArrowLeft" ? sheet.querySelector("[data-prev]") :
      event.key === "ArrowRight" ? sheet.querySelector("[data-next]") : null;
    if (!control || !sheet.open) return;
    event.preventDefault();
    control.click();
  });
}

// Prepare the incoming page before the shared dialog handler opens it.
document.addEventListener("click", event => {
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const trigger = event.target.closest(".plate[data-dialog], [data-profile-sheet] button[data-dialog]");
  if (!trigger) return;
  const incoming = document.getElementById("dialog-" + trigger.dataset.dialog);
  if (!incoming?.hasAttribute("data-profile-sheet")) return;

  const direction = trigger.hasAttribute("data-prev") ? "prev" :
    trigger.hasAttribute("data-next") ? "next" : "";
  if (!direction) {
    delete incoming.dataset.pageTurn;
    return;
  }

  incoming.dataset.pageTurn = direction;
  if (event.detail === 0) {
    queueMicrotask(() => {
      if (incoming.open) incoming.querySelector("[data-" + direction + "]")?.focus({ preventScroll: true });
    });
  }
}, true);
