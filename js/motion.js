(function () {
  "use strict";

  const HK = window.HK;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const root = document.documentElement;
  const css = name => getComputedStyle(root).getPropertyValue("--motion-" + name).trim();
  const duration = name => parseFloat(css(name));
  const pending = new WeakMap();
  const effects = new Map();

  function play(node, frames, speed = "normal", delay = 0) {
    if (!node) return;
    effects.get(node)?.cancel();
    if (reduced.matches || !node.animate) return;
    const effect = node.animate(frames, {
      duration: duration(speed), easing: css("ease"), delay, fill: "backwards"
    });
    effects.set(node, effect);
    const forget = () => { if (effects.get(node) === effect) effects.delete(node); };
    effect.onfinish = effect.oncancel = forget;
  }

  function tween(node, speed, render) {
    pending.get(node)?.();
    let frame;
    const finish = () => {
      cancelAnimationFrame(frame);
      pending.delete(node);
      render(1);
    };
    if (reduced.matches) {
      finish();
      return;
    }
    const start = performance.now();
    const length = duration(speed);
    function tick(now) {
      const t = Math.min(1, (now - start) / length);
      if (t >= 1 || reduced.matches) finish();
      else {
        render(1 - (1 - t) ** 3);
        frame = requestAnimationFrame(tick);
      }
    }
    // A replacement animation takes over from the current frame.
    pending.set(node, () => cancelAnimationFrame(frame));
    frame = requestAnimationFrame(tick);
  }

  function enter(node, x = 0, y = 14, delay = 0) {
    play(node, [{ opacity: 0, transform: "translate(" + x + "px," + y + "px)" },
      { opacity: 1, transform: "translate(0,0)" }], "normal", delay);
  }

  function progress(node, value, initial = node.value) {
    tween(node, "normal", t => { node.value = initial + (value - initial) * t; });
  }

  HK.motion = {
    reduced, duration, play, enter, tween, progress,
    start() {
      root.classList.add("motion-ready");
      document.addEventListener("toggle", event => {
        if (event.target.tagName !== "DETAILS" || !event.target.open) return;
        const content = event.target.querySelector(":scope > .detail-body") ||
          event.target.querySelector(":scope > ul, :scope > ol");
        if (content) play(content, [{ opacity: .25, transform: "scaleY(.9)" },
          { opacity: 1, transform: "scaleY(1)" }]);
      }, true);
      reduced.addEventListener("change", () => {
        if (reduced.matches) effects.forEach(effect => effect.cancel());
      });
    },
    route(section) {
      enter(section);
      if (section.dataset.route === "home") {
        enter(section.querySelector("h1"), 0, 12, 35);
        enter(section.querySelector(".hero .primary"), 0, 12, 65);
        play(section.querySelector(".hockey-sticker"), [
          { translate: "0 0" }, { translate: "0 -7px" }, { translate: "0 0" }
        ], "long");
      }
      if (!this.observer && typeof IntersectionObserver === "function") {
        this.seen = new WeakSet();
        this.observer = new IntersectionObserver(entries => {
          let count = 0;
          for (const { target, isIntersecting } of entries) {
            if (!isIntersecting) continue;
            this.observer.unobserve(target);
            this.seen.add(target);
            if (!target.matches(":focus-within")) enter(target, 0, 12, Math.min(count++, 4) * 35);
          }
        });
        document.addEventListener("focusin", event => {
          const card = event.target.closest(".card, .directory-card, .cost-examples article");
          if (card) effects.get(card)?.cancel();
        });
      }
      if (this.observer) {
        this.observer.disconnect();
        section.querySelectorAll(".card, .directory-card, .cost-examples article").forEach(card => {
          if (!this.seen.has(card)) this.observer.observe(card);
        });
      }
    }
  };
}());
