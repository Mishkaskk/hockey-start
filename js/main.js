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
  const closeMenu = HK.nav.start();
  HK.basics.start();
  const showProfile = HK.profile.start();
  HK.quiz.start();
  document.querySelectorAll("[data-price-note]").forEach(node => { node.textContent = config.priceNote; });
  HK.choose.start();
  HK.gear.start();
  HK.training.start();
  const showCost = HK.cost.start();
  HK.comfort.start();
  HK.chat.start();
  HK.family.start();
  HK.plan.start();
  HK.motion.start();
  HK.router.start(route => {
    closeMenu();
    if (route === "home") renderProgress();
    if (route === "profile") showProfile();
    if (route === "plan") HK.plan.render();
    if (route === "cost") showCost();
  });
}());
