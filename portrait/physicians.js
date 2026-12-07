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
  const trigger = event.target.closest("[data-dialog]");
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

const roomDialog = document.querySelector("#dialog-rooms");
const roomPicture = document.querySelector("#room-large");
const roomLabel = roomDialog.querySelector("[data-room-label]");
const roomViews = [
  {file:"waiting", name:"待合室", alt:"ソファの向こうに窓と銀座院の受付が見える待合室"},
  {file:"reception", name:"窓辺の受付", alt:"銀座二丁目に面した窓と受付カウンター"},
  {file:"corridor", name:"院内の廊下", alt:"壁面に沿って間接照明が続く銀座院の廊下"},
];
let currentRoom = 0;
let requestedRoom = 0;
let requestNumber = 0;

async function visitRoom(step) {
  requestedRoom = (requestedRoom + step + roomViews.length) % roomViews.length;
  const index = requestedRoom;
  const number = ++requestNumber;
  const view = roomViews[index];
  const incoming = new Image();
  incoming.src = "../assets/space-" + view.file + ".webp";
  try {
    await incoming.decode();
  } catch {
    if (number === requestNumber) {
      requestedRoom = currentRoom;
      roomLabel.textContent = "写真を読み込めませんでした";
    }
    return;
  }
  if (number !== requestNumber) return;
  currentRoom = index;
  roomPicture.src = incoming.src;
  roomPicture.alt = view.alt;
  roomLabel.textContent = view.name;
  if (window.matchMedia("(prefers-reduced-motion: no-preference)").matches && roomPicture.animate) {
    roomPicture.animate([{opacity:.45},{opacity:1}], {duration:350,easing:"ease-out"});
  }
}

roomDialog.querySelectorAll("[data-room-step]").forEach(button => {
  button.addEventListener("click", () => visitRoom(Number(button.dataset.roomStep)));
});
roomDialog.addEventListener("keydown", event => {
  if (event.altKey || event.metaKey || event.ctrlKey || event.shiftKey) return;
  if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
    event.preventDefault();
    visitRoom(event.key === "ArrowRight" ? 1 : -1);
  }
});
