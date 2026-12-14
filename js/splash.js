(function () {
  "use strict";

  const HK = window.HK;
  const key = "hk-opening-splash-seen";
  let memorySeen = false;
  let timer = 0;
  let active = false;
  const stopForPreference = () => { if (!HK.motion.enabled()) finish(); };

  function finish() {
    if (!active) return;
    active = false;
    window.clearTimeout(timer);
    document.removeEventListener("click", finish, true);
    document.removeEventListener("keydown", onKey, true);
    HK.motion.reduced.removeEventListener("change", stopForPreference);
    window.removeEventListener("hk:motionchange", stopForPreference);
    document.getElementById("opening-splash").hidden = true;
  }

  function onKey(event) {
    if (event.key === "Escape") finish();
  }

  HK.splash = {
    start() {
      const splash = document.getElementById("opening-splash");
      if (!splash || !HK.motion.enabled()) return;
      let seen = memorySeen;
      try {
        seen = window.sessionStorage.getItem(key) === "1";
        if (!seen) window.sessionStorage.setItem(key, "1");
      } catch { memorySeen = true; }
      if (seen) return;

      memorySeen = true;
      document.getElementById("splash-score-label").textContent = HK.data.config.splashScoreLabel;
      document.getElementById("splash-title").textContent = HK.data.config.siteName;
      document.getElementById("splash-skip").textContent = HK.data.config.splashSkip;
      active = true;
      splash.hidden = false;
      requestAnimationFrame(() => { if (active) splash.classList.add("is-visible"); });
      document.addEventListener("click", finish, true);
      document.addEventListener("keydown", onKey, true);
      HK.motion.reduced.addEventListener("change", stopForPreference);
      window.addEventListener("hk:motionchange", stopForPreference);
      timer = window.setTimeout(finish, 1450);
    },
    skip: finish
  };
}());
