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
      if (current) {
        current.close("replace");
      } else {
        dialogTrigger = trigger;
        trigger.focus({ preventScroll: true });
      }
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
      if (dialog.open || dialog.returnValue || document.querySelector("dialog[open]")) return;
      const focus = document.activeElement;
      // Native close usually restores focus before this queued event is delivered.
      if (!focus || focus === document.body || dialog.contains(focus)) {
        dialogTrigger?.focus({ preventScroll: true });
      }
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

function enableScrollReveals() {
  const panels = Array.from(document.querySelectorAll("[data-reveal]"));
  if (!panels.length || !("IntersectionObserver" in window)) return;

  const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting) finish(entry.target, "shown");
    }
  }, { rootMargin: "0px 0px -4% 0px" });

  function finish(panel, state) {
    observer.unobserve(panel);
    panel.dataset.revealState = state;
  }

  function showDestination(target) {
    if (!target) return;
    for (const panel of panels) {
      if (panel.dataset.revealState !== "visible" && (panel.contains(target) || target.contains(panel))) {
        finish(panel, "visible");
      }
    }
  }

  function showHash() {
    showDestination(document.getElementById(window.location.hash.slice(1)));
  }

  function showViewport() {
    const edge = document.documentElement.clientHeight;
    for (const panel of panels) {
      if (preference.matches || panel.getBoundingClientRect().top < edge) {
        finish(panel, "visible");
      } else if (!panel.dataset.revealState) {
        panel.dataset.revealState = "waiting";
        observer.observe(panel);
      }
    }
  }

  showViewport();
  showHash();
  document.addEventListener("focusin", event => showDestination(event.target));
  document.addEventListener("click", event => {
    const link = event.target.closest?.('a[href^="#"]');
    if (link) showDestination(document.getElementById(link.hash.slice(1)));
  }, true);
  window.addEventListener("hashchange", showHash);
  window.addEventListener("pageshow", event => {
    if (event.persisted) showViewport();
  });
  preference.addEventListener("change", showViewport);
}

enableScrollReveals();

function drawLoadRule() {
  const host = document.querySelector("[data-load-rule]");
  const motion = window.matchMedia("(prefers-reduced-motion: no-preference)");
  if (!host || !motion.matches) return;

  const started = performance.now();
  const pictures = [...document.querySelectorAll("[data-load-image]")];
  const resources = pictures.map(async picture => {
    try {
      await picture.decode();
    } catch {
      return;
    }
    if (performance.now() - started > 850 && motion.matches && picture.isConnected && picture.animate) {
      picture.animate([{ opacity: .45 }, { opacity: 1 }], { duration: 380, easing: "ease-out" });
    }
  });
  if (document.fonts) resources.push(document.fonts.ready);
  if (!resources.length) return;

  const rule = document.createElement("span");
  rule.className = "loading-rule";
  rule.setAttribute("aria-hidden", "true");
  host.append(rule);
  let ready = 0;
  let painted = false;
  function updateRule() {
    if (!painted) return;
    rule.style.transform = "scaleX(" + (.055 + .945 * ready / resources.length) + ")";
    if (ready === resources.length) rule.classList.add("loaded");
  }
  function advance() {
    ready++;
    updateRule();
  }
  for (const resource of resources) resource.then(advance, advance);
  requestAnimationFrame(() => requestAnimationFrame(() => {
    painted = true;
    updateRule();
  }));
  rule.addEventListener("animationend", () => rule.remove(), { once: true });
}

drawLoadRule();

// Decode moving images only when they can be seen or the visitor asks to play.
function enableEditorialFilm(frame) {
  const video = frame.querySelector("video");
  const source = video?.querySelector("source[data-src]");
  const button = frame.querySelector("[data-film-toggle]");
  const label = button?.querySelector("[data-film-state]");
  if (!source || !label) return;

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const dialog = frame.closest("dialog");
  let inView = false;
  let userChoice = null;
  let blocked = false;

  function showState() {
    const playing = !video.paused && !video.ended;
    const action = playing ? "一時停止" : "再生";
    label.textContent = action;
    button.setAttribute("aria-label", (video.getAttribute("aria-label") || "映像") + "を" + action);
    frame.dataset.playing = String(playing);
  }

  function start() {
    if (!source.hasAttribute("src")) {
      source.src = source.dataset.src;
      video.load();
    }
    video.muted = true;
    video.play().catch(error => {
      if (error.name !== "AbortError") blocked = true;
      showState();
    });
  }

  function update() {
    const automatic = !frame.hasAttribute("data-manual-film") && !reduceMotion.matches && !navigator.connection?.saveData;
    const visible = inView && !document.hidden && (!dialog || dialog.open);
    if (!visible || userChoice === false || (userChoice === null && !automatic)) video.pause();
    else if (!blocked && video.paused) start();
  }

  button.hidden = false;
  showState();
  for (const event of ["play", "pause", "ended", "error"]) video.addEventListener(event, showState);
  button.addEventListener("click", () => {
    userChoice = video.paused;
    blocked = false;
    if (userChoice) start();
    else video.pause();
  });
  if (frame.hasAttribute("data-manual-film")) {
    frame.addEventListener("click", event => {
      if (event.target.closest("picture, video")) button.click();
    });
  }
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting && entry.intersectionRatio >= .32;
      update();
    }, { threshold: [0, .32] });
    observer.observe(video);
  }
  reduceMotion.addEventListener("change", () => { userChoice = null; update(); });
  document.addEventListener("visibilitychange", update);
  dialog?.addEventListener("close", () => { video.pause(); userChoice = null; });
  window.addEventListener("pagehide", () => video.pause());
  window.addEventListener("pageshow", update);
}

document.querySelectorAll(".editorial-film").forEach(enableEditorialFilm);
