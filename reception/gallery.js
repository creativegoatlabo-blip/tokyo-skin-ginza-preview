const gallery = document.querySelector("[data-gallery]");
const stage = gallery.querySelector("[data-gallery-stage]");
const caption = gallery.querySelector("[data-gallery-label]");
const number = gallery.querySelector("[data-gallery-current]");
const controls = gallery.querySelector("[data-gallery-controls]");
const preview = gallery.querySelector("[data-gallery-preview]");
const previewMedia = preview.querySelector("[data-preview-media]");
const previewDirection = preview.querySelector("[data-preview-direction]");
const previewName = preview.querySelector("[data-preview-name]");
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
let currentFade;
let startingTouch;
let pointerStep;
let keyboardStep;
let previewStep;
let previewRequest = 0;
const thumbnails = new Map();

function imageAsset(view, variant = "") {
  return `../assets/space-${view.file}${variant}.webp`;
}

function moveFrom(index, step) {
  return (index + step + views.length) % views.length;
}

function loadThumbnail(index) {
  if (!thumbnails.has(index)) {
    const thumbnail = new Image();
    thumbnail.alt = "";
    thumbnail.src = imageAsset(views[index], "-thumb");
    thumbnails.set(index, thumbnail.decode().then(() => thumbnail).catch(() => {
      thumbnails.delete(index);
      return null;
    }));
  }
  return thumbnails.get(index);
}

async function showAdjacent(step) {
  previewStep = step;
  const request = ++previewRequest;
  if (!step) {
    preview.removeAttribute("data-open");
    return;
  }

  const index = moveFrom(displayedIndex, step);
  const thumbnail = await loadThumbnail(index);
  if (request !== previewRequest) return;
  if (!thumbnail) {
    preview.removeAttribute("data-open");
    return;
  }

  previewMedia.replaceChildren(thumbnail);
  previewDirection.textContent = step > 0 ? "次の写真" : "前の写真";
  previewName.textContent = views[index].label;
  preview.setAttribute("data-open", "");
}

async function showNext(offset) {
  requestedIndex = moveFrom(requestedIndex, offset);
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
  currentFade?.finish();
  previous.setAttribute("aria-hidden", "true");
  previous.removeAttribute("data-gallery-image");
  next.setAttribute("data-gallery-image", "");
  stage.dataset.view = view.file;
  stage.replaceChildren(previous, next);
  if (motionPreference.matches) {
    previous.remove();
  } else {
    currentFade = next.animate([
      { opacity: 0, transform: `translateX(${offset * 7}px)` },
      { opacity: 1, transform: "translateX(0)" },
    ], {
      duration: 475,
      easing: "cubic-bezier(.2, .65, .3, 1)",
    });
    currentFade.onfinish = () => previous.remove();
  }

  displayedImage = next;
  displayedIndex = index;
  number.textContent = String(index + 1).padStart(2, "0");
  caption.textContent = view.label;
  if (previewStep) showAdjacent(previewStep);
}

for (const button of controls.querySelectorAll("[data-gallery-step]")) {
  const step = Number(button.dataset.galleryStep);
  button.addEventListener("click", () => showNext(step));
  button.addEventListener("pointerenter", event => {
    if (event.pointerType !== "mouse") return;
    pointerStep = step;
    showAdjacent(step);
  });
  button.addEventListener("focus", () => {
    if (!button.matches(":focus-visible")) return;
    keyboardStep = step;
    showAdjacent(step);
  });
}

function leavePreviewArea(event) {
  if (event.pointerType !== "mouse") return;
  if (controls.contains(event.relatedTarget) || preview.contains(event.relatedTarget)) return;
  pointerStep = undefined;
  showAdjacent(keyboardStep);
}

controls.addEventListener("pointerleave", leavePreviewArea);
preview.addEventListener("pointerleave", leavePreviewArea);

document.addEventListener("keydown", event => {
  if (event.key !== "Escape" || !previewStep) return;
  pointerStep = undefined;
  keyboardStep = undefined;
  showAdjacent();
});

controls.addEventListener("focusout", event => {
  if (controls.contains(event.relatedTarget)) return;
  keyboardStep = undefined;
  showAdjacent(pointerStep);
});

if (window.matchMedia("(hover: hover)").matches) {
  window.addEventListener("load", () => {
    for (const index of views.keys()) loadThumbnail(index);
  }, { once: true });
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

motionPreference.addEventListener("change", event => {
  if (event.matches) currentFade?.finish();
});

controls.hidden = false;
