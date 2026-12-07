const gallery = document.querySelector("[data-gallery]");
const picture = gallery.querySelector("[data-gallery-image]");
const caption = gallery.querySelector("[data-gallery-label]");
const number = gallery.querySelector("[data-gallery-current]");
const previews = [...gallery.querySelectorAll("[data-gallery-preview]")];
const controls = gallery.querySelector("[data-gallery-controls]");
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

const views = [
  { file: "waiting", label: "待合室", alt: "銀座院の待合室。ソファの奥に受付がある。", width: 1124 },
  { file: "reception", label: "受付", alt: "窓と受付カウンターの手前に待合室のソファが並ぶ。", width: 1124 },
  { file: "corridor", label: "院内の廊下", alt: "石調の壁と間接照明が沿う銀座院の廊下。", width: 1114 },
  { file: "washroom", label: "洗面スペース", alt: "鏡と洗面台のある銀座院の洗面スペース。", width: 1059 },
  { file: "entry", label: "待合室の入口", alt: "廊下側から見た銀座院の待合室と受付。", width: 1124 },
];

let activeView = 0;
let requestedView = 0;
let requestCount = 0;

function asset(view, variant = "") {
  return `../assets/space-${view.file}${variant}.webp`;
}

function nextView(index, offset) {
  return (index + offset + views.length) % views.length;
}

function updatePreviews() {
  for (const [offset, button] of previews.entries()) {
    const index = nextView(activeView, offset + 1);
    const view = views[index];
    button.value = index;
    button.setAttribute("aria-label", `${view.label}の写真を見る`);
    button.querySelector("img").src = asset(view, "-thumb");
    button.querySelector("[data-gallery-preview-name]").textContent = view.label;
  }
}

async function showView(index) {
  if (index === requestedView) return;

  requestedView = index;
  const request = ++requestCount;
  const view = views[index];
  const nextImage = new Image();
  nextImage.sizes = picture.sizes;
  nextImage.srcset = `${asset(view, "-mobile")} 560w, ${asset(view)} ${view.width}w`;
  nextImage.src = asset(view);

  try {
    await nextImage.decode();
  } catch {
    if (request === requestCount) {
      requestedView = activeView;
      caption.textContent = `${views[activeView].label}（次の写真を読み込めませんでした）`;
    }
    return;
  }

  if (request !== requestCount) return;

  picture.srcset = nextImage.srcset;
  picture.src = nextImage.src;
  picture.alt = view.alt;
  number.textContent = String(index + 1).padStart(2, "0");
  caption.textContent = view.label;
  activeView = index;
  updatePreviews();

  if (!reduceMotion.matches) {
    picture.getAnimations().forEach((animation) => animation.cancel());
    picture.animate([{ opacity: .48 }, { opacity: 1 }], {
      duration: 340,
      easing: "cubic-bezier(.22, .61, .36, 1)",
    });
  }
}

for (const button of gallery.querySelectorAll("[data-gallery-step]")) {
  button.addEventListener("click", () => {
    showView(nextView(requestedView, Number(button.dataset.galleryStep)));
  });
}

for (const button of previews) {
  button.addEventListener("click", () => showView(Number(button.value)));
}

gallery.addEventListener("keydown", (event) => {
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;

  event.preventDefault();
  showView(nextView(requestedView, event.key === "ArrowLeft" ? -1 : 1));
});

// A horizontal swipe changes rooms while a vertical gesture keeps scrolling the page.
const surface = gallery.querySelector(".space-image");
let gesture;
surface.addEventListener("pointerdown", event => {
  if (!event.isPrimary || event.pointerType !== "touch") return;
  gesture = { id: event.pointerId, x: event.clientX, y: event.clientY };
});
surface.addEventListener("pointercancel", () => { gesture = null; });
surface.addEventListener("pointerup", event => {
  if (!gesture || event.pointerId !== gesture.id) return;
  const dx = event.clientX - gesture.x;
  const dy = event.clientY - gesture.y;
  gesture = null;
  if (Math.abs(dx) >= 40 && Math.abs(dx) > Math.abs(dy) * 1.5) {
    showView(nextView(requestedView, dx < 0 ? 1 : -1));
  }
});

updatePreviews();
controls.hidden = false;
gallery.querySelector("[data-gallery-previews]").hidden = false;
