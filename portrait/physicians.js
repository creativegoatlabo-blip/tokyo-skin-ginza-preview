for (const sheet of document.querySelectorAll("[data-profile-sheet]")) {
  sheet.addEventListener("keydown", event => {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const direction = { ArrowLeft: "prev", ArrowRight: "next" }[event.key];
    if (!direction) return;
    event.preventDefault();
    sheet.querySelector("[data-" + direction + "]")?.click();
  });
}
