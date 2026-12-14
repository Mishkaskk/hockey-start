(function () {
  "use strict";

  const HK = window.HK;
  const config = HK.data.config;

  function renderProgress() {
    const profile = HK.storage.get("profile");
    const result = HK.storage.get("quizResult");
    const steps = HK.basics.readSteps();
    const positionKey = (profile && profile.position) || (result && result.position);
    const position = Object.prototype.hasOwnProperty.call(config.positions, positionKey)
      ? config.positions[positionKey]
      : "";
    const hasSteps = Array.isArray(steps);
    const block = document.getElementById("home-progress");
    const positionLine = document.getElementById("progress-position");
    const stepsLine = document.getElementById("progress-steps");

    block.hidden = !(profile || result || hasSteps);
    positionLine.hidden = !position;
    positionLine.textContent = position ? config.progressPosition + ": " + position : "";
    stepsLine.hidden = block.hidden;
    const completed = hasSteps
      ? steps.slice(0, config.beginnerStepCount).filter(step => step === true).length
      : 0;
    stepsLine.textContent = config.progressSteps + ": " + completed + " / " + config.beginnerStepCount;
  }

  document.querySelectorAll("[data-site-name]").forEach(node => { node.textContent = config.siteName; });
  document.getElementById("project-year").textContent = config.year;
  document.getElementById("project-author").textContent = config.author || config.unset;
  document.getElementById("project-city").textContent = config.city || config.unset;
  document.getElementById("checked-date").textContent = config.checkedDate || config.unchecked;

  HK.storage.migrate();
  document.getElementById("site-version").textContent = "v" + config.siteVersion + " · " + config.updatedAt;
  HK.storage.showNotice();
  HK.theme.start();
  HK.images.start();
  const closeMenu = HK.nav.start();
  document.querySelectorAll("[data-price-note]").forEach(node => { node.textContent = config.priceNote; });
  const costCoverage = HK.cost.labels();
  let showProfile;
  let showCost;
  const firstOpen = {
    basics() { HK.basics.start(); HK.family.buildChecklists(); HK.comfort.trivia(); },
    quiz() { HK.quiz.start(); },
    profile() { showProfile ||= HK.profile.start(); },
    choose() { HK.choose.start(); HK.family.buildCalendar(); },
    gear() { HK.gear.start(); HK.family.buildFit(); },
    training() { HK.training.start(); },
    cost() { showCost = HK.cost.start(costCoverage); }
  };
  const opened = new Set();
  HK.comfort.start();
  HK.home.start();
  HK.chat.start();
  HK.family.start();
  HK.plan.start();
  HK.about.start();
  HK.motion.start();
  HK.router.start(route => {
    closeMenu();
    if (!opened.has(route)) {
      firstOpen[route]?.();
      opened.add(route);
    }
    if (route === "home") renderProgress();
    if (route === "profile") showProfile();
    if (route === "plan") HK.plan.render();
    if (route === "cost") showCost();
  });
  HK.splash.start();

  async function registerWorker() {
    if (!("serviceWorker" in navigator) || !["http:", "https:"].includes(location.protocol)) return;
    try {
      const workers = navigator.serviceWorker;
      const registration = await workers.register("./sw.js", { updateViaCache: "none" });
      const notice = document.getElementById("site-update");
      const message = HK.element("span", config.updateAvailable, notice);
      message.setAttribute("role", "status");
      const button = HK.element("button", config.updateAction, notice);
      button.type = "button";
      button.className = "secondary";
      let refresh = false;
      button.addEventListener("click", () => {
        if (!registration.waiting) return;
        refresh = true;
        registration.waiting.postMessage("activate-update");
      });
      workers.addEventListener("controllerchange", () => {
        if (refresh) location.reload();
        else notice.hidden = true;
      });
      const showUpdate = () => { notice.hidden = !(registration.waiting && workers.controller); };
      showUpdate();
      function watchInstall() {
        registration.installing?.addEventListener("statechange", showUpdate);
      }
      watchInstall();
      registration.addEventListener("updatefound", watchInstall);
    } catch { /* Сайт остаётся доступен, если браузер отклонил регистрацию. */ }
  }

  registerWorker();
}());
