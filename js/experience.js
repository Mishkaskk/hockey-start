(function () {
  "use strict";

  const HK = window.HK = window.HK || {};
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
  let art = null;
  let active = false;
  let scrollFrame = 0;
  let pointerX = 0;
  let pointerY = 0;
  let scrollTimer = 0;

  function enabled() {
    return Boolean(HK.motion && HK.motion.enabled() && HK.anim && HK.anim.intensity() === "rich" && !reduce.matches);
  }

  function clearTransform() {
    if (!art) return;
    art.style.transform = "";
    art.style.willChange = "";
    art.classList.remove("is-following");
    pointerX = 0;
    pointerY = 0;
  }

  function updateScene() {
    scrollFrame = 0;
    if (!art || !active || !enabled()) { clearTransform(); return; }
    const hero = art.closest(".hero");
    const bounds = hero.getBoundingClientRect();
    const progress = Math.max(0, Math.min(1, -bounds.top / Math.max(1, bounds.height)));
    const drift = -Math.round(progress * 18);
    const tiltX = pointerY * -3.2;
    const tiltY = pointerX * 4.2;
    art.style.transform = "translate3d(0," + drift + "px,0) rotateX(" + tiltX + "deg) rotateY(" + tiltY + "deg)";
  }

  function queueScene() {
    if (scrollFrame) return;
    scrollFrame = window.requestAnimationFrame(updateScene);
  }

  function pointerMove(event) {
    if (!active || !enabled() || !finePointer.matches) return;
    const bounds = art.getBoundingClientRect();
    pointerX = Math.max(-1, Math.min(1, ((event.clientX - bounds.left) / bounds.width - .5) * 2));
    pointerY = Math.max(-1, Math.min(1, ((event.clientY - bounds.top) / bounds.height - .5) * 2));
    art.style.willChange = "transform";
    queueScene();
  }

  function pointerLeave() {
    pointerX = 0;
    pointerY = 0;
    queueScene();
    window.setTimeout(() => { if (art && !art.matches(":hover")) art.style.willChange = ""; }, 650);
  }

  function route(section) {
    const nextArt = section && section.dataset.route === "home" ? section.querySelector(".hero-art") : null;
    if (art && art !== nextArt) clearTransform();
    art = nextArt;
    active = Boolean(art);
    if (!art) return;
    if (!enabled()) { clearTransform(); return; }
    if (!art.dataset.introPlayed) {
      art.dataset.introPlayed = "true";
      art.classList.add("is-intro");
      const puck = art.querySelector(".puck");
      const introArt = art;
      if (puck) puck.addEventListener("animationend", () => introArt.classList.remove("is-intro"), { once: true });
    }
    queueScene();
  }

  function syncMotion() {
    if (!enabled()) {
      if (art) art.classList.remove("is-intro");
      clearTransform();
      return;
    }
    if (active) queueScene();
  }

  window.addEventListener("scroll", () => {
    if (!active || !enabled()) return;
    art.classList.add("is-following");
    art.style.willChange = "transform";
    queueScene();
    window.clearTimeout(scrollTimer);
    scrollTimer = window.setTimeout(() => {
      if (art) {
        art.classList.remove("is-following");
        if (!art.matches(":hover")) art.style.willChange = "";
      }
    }, 180);
  }, { passive: true });
  window.addEventListener("resize", queueScene, { passive: true });
  window.addEventListener("hk:motionchange", syncMotion);
  reduce.addEventListener("change", syncMotion);
  if (finePointer.matches) {
    document.addEventListener("pointermove", event => {
      if (event.target.closest(".hero-art")) pointerMove(event);
    }, { passive: true });
    document.addEventListener("pointerout", event => {
      if (event.target.closest(".hero-art") && !event.relatedTarget?.closest(".hero-art")) pointerLeave();
    }, { passive: true });
  }

  HK.experience = { route, enabled };
}());
