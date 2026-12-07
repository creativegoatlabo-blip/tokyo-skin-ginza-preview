const modalTriggers = document.querySelectorAll("[data-dialog]");
let returnFocus;

for (const trigger of modalTriggers) {
  if (typeof HTMLDialogElement === "function" && typeof HTMLDialogElement.prototype.showModal === "function") {
    trigger.setAttribute("aria-haspopup", "dialog");
  }

  trigger.addEventListener("click", (event) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

    const dialog = document.getElementById(`dialog-${trigger.dataset.dialog}`);
    if (!dialog || typeof dialog.showModal !== "function") return;

    event.preventDefault();
    const currentDialog = trigger.closest("dialog");
    if (currentDialog) {
      currentDialog.close("replace");
    } else {
      returnFocus = trigger;
    }
    dialog.returnValue = "";
    dialog.showModal();
  });
}

for (const dialog of document.querySelectorAll("dialog")) {
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener("close", () => {
    if (dialog.returnValue) return;
    returnFocus?.focus({ preventScroll: true });
  });
}

for (const link of document.querySelectorAll("[data-close-dialog]")) {
  link.addEventListener("click", (event) => {
    const destination = document.getElementById(link.hash.slice(1));
    if (!destination) return;

    event.preventDefault();
    link.closest("dialog").close("navigate");
    destination.setAttribute("tabindex", "-1");
    history.pushState(null, "", link.hash);
    destination.focus({ preventScroll: true });
    destination.scrollIntoView();
  });
}
