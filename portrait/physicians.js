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

// Keep the next-page keyboard control ready after a profile is replaced.
document.addEventListener("click", event => {
  if (event.button !== 0 || event.detail !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const control = event.target.closest("[data-profile-sheet] :is([data-prev], [data-next])");
  if (!control) return;
  const incoming = document.getElementById("dialog-" + control.dataset.dialog);
  const direction = control.hasAttribute("data-prev") ? "prev" : "next";
  queueMicrotask(() => {
    if (incoming?.open) incoming.querySelector("[data-" + direction + "]")?.focus({ preventScroll: true });
  });
}, true);

const roomDialog = document.querySelector("#dialog-rooms");
const roomPicture = document.querySelector("#room-large");
const roomLabel = roomDialog.querySelector("[data-room-label]");
const roomViews = [
  {file:"waiting", name:"待合室", alt:"ソファの向こうに窓と銀座院の受付が見える待合室"},
  {file:"reception", name:"窓辺の受付", alt:"銀座二丁目に面した窓と受付カウンター"},
  {file:"corridor", name:"院内の廊下", alt:"壁面に沿って間接照明が続く銀座院の廊下"},
  {file:"entry", name:"待合室の入口", alt:"廊下から待合室と受付の方を見た風景"},
  {file:"washroom", name:"洗面スペース", alt:"鏡と洗面台が並んだ院内の洗面スペース"},
];
let currentRoom = 0;
let requestedRoom = 0;
let requestNumber = 0;
let roomTransition;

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
  roomTransition?.cancel();
  if (window.matchMedia("(prefers-reduced-motion: no-preference)").matches && roomPicture.animate) {
    roomTransition = roomPicture.animate([{opacity:.45},{opacity:1}], {duration:350,easing:"ease-out"});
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
