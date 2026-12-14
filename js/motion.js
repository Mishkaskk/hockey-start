(function () {
  "use strict";

  const HK = window.HK;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const root = document.documentElement;
  const css = name => getComputedStyle(root).getPropertyValue("--motion-" + name).trim();
  const milliseconds = name => {
    const value = getComputedStyle(root).getPropertyValue("--" + name).trim();
    return value.endsWith("ms") ? parseFloat(value) : parseFloat(value) * 1000;
  };
  const duration = name => parseFloat(css(name));
  const effects = new Map();
  const transitionPanel = document.getElementById("route-transition");
  let routeJob = null;
  let routeToken = 0;
  const routeNumber = route => {
    const section = document.querySelector('[data-route="' + route + '"]');
    return section ? String(Array.from(document.querySelectorAll("main [data-route]")).indexOf(section) + 1).padStart(2, "0") : "00";
  };

  function transitionType(from, to) {
    if (to === "quiz") return "faceoff";
    if ((from === "profile" && to === "gear") || (from === "gear" && to === "profile")) return "puck";
    if (to === "cost") return "scoreboard";
    return "ice";
  }

  function cleanupRoute(job) {
    if (routeJob !== job) return;
    routeJob = null;
    job.effects.forEach(effect => effect.cancel());
    transitionPanel.classList.remove("is-running");
    transitionPanel.hidden = true;
  }

  function cancelRoute(applyPending) {
    const job = routeJob;
    if (!job) return;
    routeJob = null;
    job.effects.forEach(effect => effect.cancel());
    transitionPanel.classList.remove("is-running");
    transitionPanel.hidden = true;
    if (applyPending) job.apply();
  }

  function animatePart(job, node, frames, duration) {
    if (routeJob !== job) return Promise.resolve();
    return new Promise(resolve => {
      const easing = getComputedStyle(root).getPropertyValue("--route-ease").trim() || css("ease");
      const effect = node.animate(frames, { duration, easing, fill: "both" });
      job.effects.push(effect);
      effect.onfinish = resolve;
      effect.oncancel = resolve;
    });
  }

  async function runRoute(job) {
    const half = Math.min(milliseconds("route-half"), milliseconds("route-duration") / 2);
    const type = job.type;
    const outer = transitionPanel;
    const circle = outer.querySelector(".route-center-circle");
    const puck = outer.querySelector(".route-puck");
    const oldScore = outer.querySelector(".route-score-old");
    const newScore = outer.querySelector(".route-score-new");
    if (type === "faceoff") {
      await animatePart(job, circle, [
        { transform: "translate(-50%, -50%) scale(.01)", opacity: .6 },
        { transform: "translate(-50%, -50%) scale(26)", opacity: 1 }
      ], half);
    } else {
      const entering = [animatePart(job, outer, [
        { transform: "translateX(-100%)", opacity: 1 }, { transform: "translateX(0)", opacity: 1 }
      ], half)];
      if (type === "puck") entering.push(animatePart(job, puck, [
        { transform: "translate(-50%, -50%) translateX(-65vw)", opacity: 0 },
        { transform: "translate(-50%, -50%) translateX(0)", opacity: 1 }
      ], half));
      if (type === "scoreboard") {
        entering.push(animatePart(job, oldScore, [
          { transform: "translateY(0)", opacity: 1 }, { transform: "translateY(-110%)", opacity: 0 }
        ], half));
        entering.push(animatePart(job, newScore, [
          { transform: "translateY(110%)", opacity: 0 }, { transform: "translateY(0)", opacity: 1 }
        ], half));
      }
      await Promise.all(entering);
    }
    if (routeJob !== job) return;
    job.apply();
    if (type === "faceoff") {
      await animatePart(job, circle, [
        { transform: "translate(-50%, -50%) scale(26)", opacity: 1 },
        { transform: "translate(-50%, -50%) scale(.01)", opacity: .6 }
      ], half);
    } else {
      const leaving = [animatePart(job, outer, [
        { transform: "translateX(0)", opacity: 1 }, { transform: "translateX(100%)", opacity: 1 }
      ], half)];
      if (type === "puck") leaving.push(animatePart(job, puck, [
        { transform: "translate(-50%, -50%) translateX(0)", opacity: 1 },
        { transform: "translate(-50%, -50%) translateX(65vw)", opacity: 0 }
      ], half));
      await Promise.all(leaving);
    }
    cleanupRoute(job);
  }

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
    render(1);
  }

  function enter(node, x = 0, y = 14, delay = 0) {
    play(node, [{ opacity: 0, transform: "translate(" + x + "px," + y + "px)" },
      { opacity: 1, transform: "translate(0,0)" }], "normal", delay);
  }

  function progress(node, value) { node.value = value; }

  HK.motion = {
    reduced, duration, play, enter, tween, progress,
    transitionType,
    hasPendingTransition() { return Boolean(routeJob); },
    enabled() {
      return !reduced.matches && HK.storage.get("transitionAnimations", true) !== false;
    },
    transition(from, to, apply) {
      cancelRoute(false);
      if (!this.enabled() || !transitionPanel?.animate) { apply(); return; }
      const job = { id: ++routeToken, from, to, type: transitionType(from, to), apply, effects: [] };
      routeJob = job;
      transitionPanel.dataset.variant = job.type;
      transitionPanel.querySelector(".route-score-old").textContent = routeNumber(from);
      transitionPanel.querySelector(".route-score-new").textContent = routeNumber(to);
      transitionPanel.hidden = false;
      transitionPanel.classList.add("is-running");
      runRoute(job).catch(() => {
        if (routeJob === job) { cleanupRoute(job); job.apply(); }
      });
    },
    start() {
      root.classList.add("motion-ready");
      const settings = document.getElementById("transition-setting");
      if (settings) {
        const label = document.createElement("label");
        label.className = "theme-control transition-control";
        const input = document.createElement("input");
        input.type = "checkbox";
        input.checked = this.enabled();
        input.disabled = reduced.matches;
        const caption = document.createElement("span");
        caption.textContent = HK.data.config.transitionLabel + ": ";
        const state = document.createElement("strong");
        state.textContent = input.checked ? HK.data.config.transitionOn : HK.data.config.transitionOff;
        label.append(input, caption, state);
        settings.append(label);
        const sync = () => {
          input.checked = this.enabled();
          input.disabled = reduced.matches;
          state.textContent = input.checked ? HK.data.config.transitionOn : HK.data.config.transitionOff;
          if (!this.enabled()) cancelRoute(true);
        };
        input.addEventListener("change", () => {
          HK.storage.set("transitionAnimations", input.checked);
          sync();
          window.dispatchEvent(new Event("hk:motionchange"));
        });
        reduced.addEventListener("change", sync);
      }
      document.addEventListener("toggle", event => {
        if (event.target.tagName !== "DETAILS" || !event.target.open) return;
        const content = event.target.querySelector(":scope > .detail-body") ||
          event.target.querySelector(":scope > ul, :scope > ol");
        if (content) play(content, [{ opacity: .25, transform: "scaleY(.9)" },
          { opacity: 1, transform: "scaleY(1)" }]);
      }, true);
      reduced.addEventListener("change", () => {
        if (reduced.matches) {
          effects.forEach(effect => effect.cancel());
          cancelRoute(true);
        }
      });
    },
    route(section) {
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
