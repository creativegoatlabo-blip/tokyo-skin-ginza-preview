const gallery = document.querySelector("[data-gallery]");
const stage = gallery.querySelector("[data-gallery-stage]");
const detail = gallery.querySelector("[data-gallery-detail]");
const detailLabel = gallery.querySelector("[data-gallery-detail-label]");
const detailHit = gallery.querySelector("[data-gallery-detail-hit]");
const caption = gallery.querySelector("[data-gallery-label]");
const count = gallery.querySelector("[data-gallery-current]");
const controls = gallery.querySelector("[data-gallery-controls]");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

const rooms = [
  { file: "reception", label: "受付と待合室", alt: "銀座院の受付。窓に沿って受付カウンターとソファが並ぶ。", width: 1124, height: 748 },
  { file: "corridor", label: "院内の廊下", alt: "石調の壁と照明が続く銀座院の廊下。", width: 1114, height: 749 },
  { file: "entry", label: "待合室の入口", alt: "廊下側から見た銀座院の待合室と受付。", width: 1124, height: 748 },
  { file: "waiting", label: "待合室", alt: "ソファの奥にカウンターとペンダント照明のある待合室。", width: 1124, height: 748 },
  { file: "washroom", label: "洗面スペース", alt: "鏡と洗面台が並ぶ銀座院の洗面スペース。", width: 1059, height: 748 },
];

let currentImage = stage.querySelector("[data-gallery-image]");
let requested = 0;
let selected = 0;
let requestNumber = 0;
let currentFade;
let startingPoint;

function stepFrom(index, delta) {
  return (index + delta + rooms.length) % rooms.length;
}

function roomImage(room) {
  return `../assets/space-${room.file}.webp`;
}

async function selectPhoto(delta) {
  requested = stepFrom(requested, delta);
  const index = requested;
  const request = ++requestNumber;
  const room = rooms[index];
  const image = new Image(room.width, room.height);
  image.alt = room.alt;
  image.dataset.view = room.file;
  image.src = roomImage(room);

  try {
    await image.decode();
  } catch {
    if (request === requestNumber) {
      requested = selected;
      caption.textContent = "写真を読み込めませんでした";
    }
    return;
  }

  if (request !== requestNumber) return;

  currentFade?.finish();
  const previousImage = currentImage;
  previousImage.removeAttribute("data-gallery-image");
  previousImage.setAttribute("aria-hidden", "true");
  image.setAttribute("data-gallery-image", "");
  stage.replaceChildren(previousImage, image);

  if (reducedMotion.matches) {
    previousImage.remove();
  } else {
    currentFade = image.animate([
      { opacity: 0, transform: `translateX(${delta * 9}px)` },
      { opacity: 1, transform: "translateX(0)" },
    ], { duration: 440, easing: "cubic-bezier(.2,.65,.23,1)" });
    currentFade.onfinish = () => previousImage.remove();
  }

  const next = rooms[stepFrom(index, 1)];
  detail.dataset.view = next.file;
  detail.src = roomImage(next);
  detailLabel.textContent = next.label;
  detailHit.setAttribute("aria-label", `次の写真を見る ${next.label}`);
  currentImage = image;
  selected = index;
  count.textContent = String(index + 1);
  caption.textContent = room.label;
}

for (const control of controls.querySelectorAll("[data-gallery-step]")) {
  control.addEventListener("click", () => selectPhoto(Number(control.dataset.galleryStep)));
}

detailHit.addEventListener("click", () => selectPhoto(1));

gallery.addEventListener("keydown", event => {
  if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
  if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;

  event.preventDefault();
  selectPhoto(event.key === "ArrowLeft" ? -1 : 1);
});

stage.addEventListener("pointerdown", event => {
  if (event.pointerType !== "touch" || !event.isPrimary) return;
  startingPoint = { id: event.pointerId, x: event.clientX, y: event.clientY };
});

stage.addEventListener("pointerup", event => {
  if (startingPoint?.id !== event.pointerId) return;
  const x = event.clientX - startingPoint.x;
  const y = event.clientY - startingPoint.y;
  startingPoint = undefined;
  if (Math.abs(x) >= 43 && Math.abs(x) >= Math.abs(y) * 1.35) selectPhoto(x < 0 ? 1 : -1);
});

stage.addEventListener("pointercancel", () => {
  startingPoint = undefined;
});

reducedMotion.addEventListener?.("change", event => {
  if (event.matches) currentFade?.finish();
});

controls.hidden = false;
detailHit.hidden = false;
detailLabel.parentElement.hidden = false;
