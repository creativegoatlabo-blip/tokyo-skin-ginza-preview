/* Ordinary links remain usable when modal dialogs are unavailable. */
const supportsDialog = typeof HTMLDialogElement === "function" &&
  typeof HTMLDialogElement.prototype.showModal === "function";
let dialogTrigger;

if (supportsDialog) {
  for (const trigger of document.querySelectorAll("[data-dialog]")) {
    const dialog = document.getElementById("dialog-" + trigger.dataset.dialog);
    if (!dialog) continue;
    trigger.setAttribute("aria-haspopup", "dialog");
    trigger.setAttribute("aria-controls", dialog.id);
    trigger.addEventListener("click", event => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      const current = trigger.closest("dialog");
      if (current) current.close("replace");
      else dialogTrigger = trigger;
      dialog.returnValue = "";
      dialog.showModal();
    });
  }
  for (const dialog of document.querySelectorAll("dialog")) {
    dialog.addEventListener("click", event => {
      if (event.target !== dialog) return;
      const box = dialog.getBoundingClientRect();
      if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) dialog.close();
    });
    dialog.addEventListener("close", () => {
      if (!dialog.returnValue) dialogTrigger?.focus({preventScroll:true});
    });
  }
}
for (const link of document.querySelectorAll("[data-close-dialog]")) {
  link.addEventListener("click", event => {
    const destination = document.getElementById(link.hash.slice(1));
    if (!destination || !link.closest("dialog")?.open) return;
    event.preventDefault();
    link.closest("dialog").close("navigate");
    history.pushState(null,"",link.hash);
    destination.setAttribute("tabindex","-1");
    destination.focus({preventScroll:true});
    destination.scrollIntoView();
  });
}
