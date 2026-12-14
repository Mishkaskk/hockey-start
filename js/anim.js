(function () {
  "use strict";

  const HK = window.HK = window.HK || {};
  const root = document.documentElement;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const durations = { fast: 150, base: 300, slow: 600, hero: 900 };
  const effects = new WeakMap();
  const activeEffects = new Map();
  const seen = new WeakSet();
  let observer = null;
  let snowSection = null;
  let snowObserver = null;
  let floatingSticker = null;
  let celebrated = false;
  let scrollFrame = 0;
  let scrollScheduled = false;
  const active = new Set();
  const intensity = () => HK.data.config.animations?.intensity || "standard";

  function enabled() {
    const configDefault = HK.data.config.animations?.enabled !== false;
    const saved = HK.storage.get("animationsEnabled", HK.storage.get("transitionAnimations", configDefault));
    return !reduced.matches && configDefault && saved !== false;
  }

  function finish(node, effect) {
    if (effects.get(node) !== effect) return;
    effects.delete(node);
    activeEffects.delete(node);
    node.classList.remove("animation-active");
    node.style.willChange = "";
    active.delete(node);
  }

  function animate(node, frames, options = {}) {
    if (!node) return;
    effects.get(node)?.cancel();
    if (!enabled() || typeof node.animate !== "function" || active.size >= 40) {
      node.classList.add("is-revealed");
      return;
    }
    const effect = node.animate(frames, {
      duration: options.duration || durations.base,
      easing: options.easing || "cubic-bezier(.22, .61, .36, 1)",
      delay: options.delay || 0,
      fill: "both"
    });
    effects.set(node, effect);
    activeEffects.set(node, effect);
    active.add(node);
    node.classList.add("animation-active");
    node.style.willChange = "transform, opacity";
    effect.onfinish = effect.oncancel = () => finish(node, effect);
  }

  function revealOne(node, index = 0) {
    if (!node || seen.has(node)) return;
    seen.add(node);
    if (!enabled()) { node.classList.add("is-revealed"); return; }
    node.classList.add("anim-up");
    animate(node, [
      { opacity: 0, transform: "translateY(12px)" },
      { opacity: 1, transform: "translateY(0)" }
    ], { duration: durations.base, delay: Math.min(index, 7) * 65 });
    node.classList.add("is-revealed");
  }

  function observeBatch(nodes) {
    if (!enabled() || !nodes.length) {
      nodes.forEach(node => revealOne(node));
      return;
    }
    let offset = 0;
    const batch = () => {
      nodes.slice(offset, offset + 8).forEach((node, index) => revealOne(node, index));
      offset += 8;
      if (offset < nodes.length) window.setTimeout(batch, durations.base + 8 * 65);
    };
    batch();
  }

  function reveal(container = document) {
    if (!enabled()) {
      container.querySelectorAll(".panel, .card, table, .directory-card, .steps li, .terms-grid > div").forEach(node => node.classList.add("is-revealed"));
      return;
    }
    const nodes = [...container.querySelectorAll(".panel, .card, table, .directory-card, .steps li, .terms-grid > div")]
      .filter(node => !seen.has(node));
    if (!nodes.length) return;
    if (!observer && typeof IntersectionObserver === "function") {
      observer = new IntersectionObserver(entries => {
        const visible = entries.filter(entry => entry.isIntersecting).map(entry => entry.target);
        visible.forEach(node => observer.unobserve(node));
        observeBatch(visible);
      }, { rootMargin: "0px 0px -5% 0px", threshold: .04 });
    }
    if (!observer) { observeBatch(nodes); return; }
    nodes.forEach(node => {
      node.dataset.animTilt = "";
      observer.observe(node);
    });
  }

  function stagger(list, stepMs = 70) {
    const nodes = Array.from(list || []).filter(node => node && !seen.has(node));
    if (!enabled()) { nodes.forEach(revealOne); return; }
    let offset = 0;
    const batch = () => {
      nodes.slice(offset, offset + 8).forEach((node, index) => {
        seen.add(node);
        node.classList.add("anim-up");
        animate(node, [{ opacity: 0, transform: "translateY(12px)" },
          { opacity: 1, transform: "translateY(0)" }], { delay: index * stepMs });
        node.classList.add("is-revealed");
      });
      offset += 8;
      if (offset < nodes.length) window.setTimeout(batch, durations.base + Math.min(7, nodes.length - offset) * stepMs);
    };
    batch();
  }

  function tween(node, ms, render) {
    if (!node) return;
    const previous = effects.get(node);
    previous?.cancel();
    if (!enabled() || typeof requestAnimationFrame !== "function" || active.size >= 40) { render(1); return; }
    let start = 0;
    let frame = 0;
    let cancelled = false;
    const effect = { cancel() { cancelled = true; cancelAnimationFrame(frame); active.delete(node); activeEffects.delete(node); node.classList.remove("animation-active"); node.style.willChange = ""; } };
    node.classList.add("animation-active");
    node.style.willChange = "transform, opacity";
    active.add(node);
    activeEffects.set(node, effect);
    const step = timestamp => {
      if (cancelled) return;
      if (!start) start = timestamp;
      const progress = Math.min(1, (timestamp - start) / Math.max(1, ms));
      const eased = 1 - Math.pow(1 - progress, 3);
      render(eased);
      if (progress < 1) frame = requestAnimationFrame(step);
      else {
        active.delete(node);
        activeEffects.delete(node);
        node.classList.remove("animation-active");
        node.style.willChange = "";
        effects.delete(node);
      }
    };
    effects.set(node, effect);
    frame = requestAnimationFrame(step);
  }

  function countUp(el, to, ms = durations.slow, formatter) {
    const previous = effects.get(el);
    previous?.cancel();
    if (!enabled() || !Number.isFinite(to)) {
      el.textContent = formatter ? formatter(to) : String(to);
      return;
    }
    const from = Number(el.dataset.countValue || 0);
    let start = 0;
    let frame = 0;
    let cancelled = false;
    const effect = { cancel() { cancelled = true; cancelAnimationFrame(frame); activeEffects.delete(el); effects.delete(el); } };
    effects.set(el, effect);
    activeEffects.set(el, effect);
    const step = timestamp => {
      if (cancelled) return;
      if (!start) start = timestamp;
      const t = Math.min(1, (timestamp - start) / Math.max(1, ms));
      const current = Math.round(from + (to - from) * (1 - Math.pow(1 - t, 3)));
      el.textContent = formatter ? formatter(current) : String(current);
      el.dataset.countValue = String(current);
      if (t < 1) frame = requestAnimationFrame(step);
      else { effects.delete(el); activeEffects.delete(el); }
    };
    frame = requestAnimationFrame(step);
  }

  function createSnow(section) {
    if (snowSection === section && section.querySelector(".snow-layer")) return;
    snowObserver?.disconnect();
    snowSection?.querySelector(".snow-layer")?.remove();
    floatingSticker?.classList.remove("is-floating", "is-paused");
    floatingSticker = null;
    snowSection = section;
    if (!enabled() || intensity() !== "rich" || (navigator.hardwareConcurrency && navigator.hardwareConcurrency < 4)) return;
    const layer = document.createElement("div");
    layer.className = "snow-layer is-active";
    layer.setAttribute("aria-hidden", "true");
    for (let index = 0; index < 12; index += 1) {
      const flake = document.createElement("i");
      flake.className = "snowflake";
      flake.style.left = (4 + index * 8) + "%";
      flake.style.setProperty("--snow-duration", (8 + index % 5) + "s");
      flake.style.setProperty("--snow-delay", (-index * .8) + "s");
      layer.append(flake);
    }
    section.querySelector(".hero")?.prepend(layer);
    const sticker = section.querySelector(".hockey-sticker");
    floatingSticker = sticker;
    sticker?.classList.add("is-floating");
    if (typeof IntersectionObserver === "function") {
      snowObserver = new IntersectionObserver(entries => {
        entries.forEach(entry => {
          layer.classList.toggle("is-paused", !entry.isIntersecting);
          sticker?.classList.toggle("is-paused", !entry.isIntersecting);
        });
      });
      snowObserver.observe(section.querySelector(".hero"));
    }
  }

  function confetti() {
    if (!enabled() || intensity() !== "rich" || celebrated) return;
    celebrated = true;
    const key = "hk-beginner-celebrated";
    try { if (sessionStorage.getItem(key) === "1") return; sessionStorage.setItem(key, "1"); } catch { /* Празднование одноразовое в памяти страницы. */ }
    const layer = document.createElement("div");
    layer.className = "confetti-layer is-running";
    layer.setAttribute("aria-hidden", "true");
    for (let index = 0; index < 24; index += 1) {
      const piece = document.createElement("i");
      piece.className = "confetti-piece";
      piece.style.setProperty("--confetti-x", (4 + index * 4) + "vw");
      piece.style.setProperty("--confetti-dx", ((index % 2 ? 1 : -1) * (18 + index % 7 * 5)) + "px");
      piece.style.animationDelay = (index % 8 * 24) + "ms";
      layer.append(piece);
    }
    document.body.append(layer);
    window.setTimeout(() => layer.remove(), 1700);
  }

  function shake(node) {
    if (!enabled() || !node) return;
    node.classList.remove("invalid-motion");
    void node.offsetWidth;
    node.classList.add("invalid-motion");
    node.addEventListener("animationend", () => node.classList.remove("invalid-motion"), { once: true });
  }

  function ripple(event) {
    if (!enabled() || !event.target.closest("button, .primary, .card")) return;
    const host = event.target.closest("button, .primary, .card");
    if (host.matches(":disabled") || document.querySelectorAll(".hk-ripple.is-running").length >= 8) return;
    const rect = host.getBoundingClientRect();
    const size = Math.max(rect.width, rect.height) * 1.65;
    const wave = document.createElement("i");
    wave.className = "hk-ripple is-running";
    wave.setAttribute("aria-hidden", "true");
    wave.style.setProperty("--ripple-x", (event.clientX - rect.left) + "px");
    wave.style.setProperty("--ripple-y", (event.clientY - rect.top) + "px");
    wave.style.setProperty("--ripple-size", size + "px");
    host.classList.add("ripple-host");
    host.append(wave);
    window.setTimeout(() => wave.remove(), durations.slow);
  }

  function updateScroll() {
    scrollScheduled = false;
    const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    document.getElementById("scroll-progress-fill").style.transform = "scaleX(" + Math.min(1, window.scrollY / max) + ")";
    document.getElementById("scroll-top").classList.toggle("is-visible", window.scrollY > 600);
    const header = document.querySelector(".site-header");
    if (header) {
      const scrolled = window.scrollY > 24;
      if (scrolled !== (header.dataset.scrolled === "true")) {
        header.style.willChange = "transform";
        header.dataset.scrolled = String(scrolled);
        window.setTimeout(() => { header.style.willChange = ""; }, durations.fast + 30);
      }
    }
  }

  function queueScroll() {
    if (scrollScheduled) return;
    scrollScheduled = true;
    scrollFrame = requestAnimationFrame(updateScroll);
  }

  function start() {
    if (root.dataset.animationsReady === "true") return;
    root.dataset.animationsReady = "true";
    document.getElementById("scroll-top").textContent = HK.data.config.scrollTop;
    document.getElementById("scroll-top").addEventListener("click", () => {
      window.scrollTo({ top: 0, behavior: enabled() ? "smooth" : "auto" });
    });
    window.addEventListener("scroll", queueScroll, { passive: true });
    window.addEventListener("resize", queueScroll, { passive: true });
    document.addEventListener("pointerdown", ripple, { passive: true });
    document.addEventListener("focusin", event => {
      const card = event.target.closest(".panel, .card, .directory-card, .period-card");
      if (card && !card.classList.contains("is-revealed")) revealOne(card);
    });
    document.addEventListener("invalid", event => shake(event.target), true);
    document.addEventListener("visibilitychange", () => {
      if (snowSection) snowSection.querySelector(".snow-layer")?.classList.toggle("is-paused", document.hidden);
      floatingSticker?.classList.toggle("is-paused", document.hidden);
    });
    reduced.addEventListener("change", () => {
      if (reduced.matches) {
        activeEffects.forEach(effect => effect.cancel());
        document.querySelectorAll(".animation-active").forEach(node => { node.getAnimations().forEach(effect => effect.cancel()); node.style.willChange = ""; });
        if (snowSection) snowSection.querySelector(".snow-layer")?.remove();
        floatingSticker?.classList.remove("is-floating", "is-paused");
        floatingSticker = null;
        document.querySelectorAll(".anim-fade, .anim-up, .anim-left, .anim-right, .anim-zoom, .anim-pop").forEach(node => node.classList.add("is-revealed"));
      } else {
        const section = document.querySelector('main section[data-route="home"]:not([hidden])');
        if (section) createSnow(section);
      }
    });
    queueScroll();
  }

  HK.anim = {
    enabled, intensity, durations, reveal, countUp, stagger, tween, confetti, shake, start,
    preferenceChanged() {
      root.dataset.animations = enabled() ? "on" : "off";
      if (!enabled() && snowSection) {
        snowSection.querySelector(".snow-layer")?.remove();
        floatingSticker?.classList.remove("is-floating", "is-paused");
        floatingSticker = null;
      }
      else if (enabled()) {
        const section = document.querySelector("main section[data-route]:not([hidden])");
        if (section) this.route(section);
      }
    },
    route(section) {
      if (!section || !enabled()) { if (section) reveal(section); return; }
      reveal(section);
      if (section.dataset.route === "home") {
        createSnow(section);
        const primary = section.querySelector(".hero .primary");
        if (primary && !primary.dataset.pulsed) {
          primary.dataset.pulsed = "true";
          primary.classList.add("hero-primary", "is-pulsing");
          primary.addEventListener("animationend", () => primary.classList.remove("is-pulsing"), { once: true });
        }
      }
    }
  };
}());
