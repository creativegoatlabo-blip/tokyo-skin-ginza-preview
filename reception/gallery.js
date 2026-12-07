const gallery = document.querySelector("[data-gallery]");
const stage = gallery.querySelector("[data-gallery-stage]");
const caption = gallery.querySelector("[data-gallery-label]");
const number = gallery.querySelector("[data-gallery-current]");
const controls = gallery.querySelector("[data-gallery-controls]");
const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");

const views = [
  { file: "entry", label: "受付・待合", alt: "銀座院の受付と待合室。通路に沿って石調の壁と照明が続く。", width: 1124, height: 748 },
  { file: "reception", label: "窓側の待合", alt: "銀座の街に面した窓の前に、受付カウンターとソファが並ぶ。", width: 1124, height: 748 },
  { file: "waiting", label: "待合室", alt: "銀座院の待合室。ソファの奥に受付がある。", width: 1124, height: 748 },
  { file: "washroom", label: "洗面スペース", alt: "鏡と洗面台のある銀座院の洗面スペース。", width: 1059, height: 748 },
  { file: "corridor", label: "院内の廊下", alt: "石調の壁と間接照明が沿う銀座院の廊下。", width: 1114, height: 749 },
];

let displayedImage = gallery.querySelector("[data-gallery-image]");
let displayedIndex = 0;
let requestedIndex = 0;
let requestCount = 0;
let startingTouch;

function imageAsset(view, variant = "") {
  return `../assets/space-${view.file}${variant}.webp`;
}

async function showNext(offset) {
  requestedIndex = (requestedIndex + offset + views.length) % views.length;
  const index = requestedIndex;
  const request = ++requestCount;
  const view = views[index];
  const next = new Image(view.width, view.height);
  next.alt = view.alt;
  next.sizes = displayedImage.sizes;
  next.dataset.view = view.file;
  next.srcset = `${imageAsset(view, "-mobile")} 560w, ${imageAsset(view)} ${view.width}w`;
  next.src = imageAsset(view);

  try {
    await next.decode();
  } catch {
    if (request === requestCount) {
      requestedIndex = displayedIndex;
      caption.textContent = "写真を読み込めませんでした";
    }
    return;
  }

  if (request !== requestCount) return;

  const previous = displayedImage;
  previous.getAnimations().forEach(animation => animation.finish());
  previous.setAttribute("aria-hidden", "true");
  previous.removeAttribute("data-gallery-image");
  next.setAttribute("data-gallery-image", "");
  stage.dataset.view = view.file;
  stage.replaceChildren(previous, next);
  if (motionPreference.matches) {
    previous.remove();
  } else {
    const fade = next.animate([{ opacity: 0 }, { opacity: 1 }], {
      duration: 470,
      easing: "cubic-bezier(.2, .65, .3, 1)",
    });
    fade.onfinish = () => previous.remove();
  }

  displayedImage = next;
  displayedIndex = index;
  number.textContent = String(index + 1).padStart(2, "0");
  caption.textContent = view.label;
}

for (const button of controls.querySelectorAll("[data-gallery-step]")) {
  button.addEventListener("click", () => showNext(Number(button.dataset.galleryStep)));
}

gallery.addEventListener("keydown", event => {
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;

  event.preventDefault();
  showNext(event.key === "ArrowLeft" ? -1 : 1);
});

stage.addEventListener("pointerdown", event => {
  if (!event.isPrimary || event.pointerType !== "touch") return;
  startingTouch = { x: event.clientX, y: event.clientY, id: event.pointerId };
});

stage.addEventListener("pointerup", event => {
  if (startingTouch?.id !== event.pointerId) return;

  const deltaX = event.clientX - startingTouch.x;
  const deltaY = event.clientY - startingTouch.y;
  startingTouch = undefined;
  if (Math.abs(deltaX) >= 42 && Math.abs(deltaX) > Math.abs(deltaY) * 1.35) {
    showNext(deltaX < 0 ? 1 : -1);
  }
});

stage.addEventListener("pointercancel", () => {
  startingTouch = undefined;
});

controls.hidden = false;
