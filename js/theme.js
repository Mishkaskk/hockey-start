(function () {
  "use strict";

  const HK = window.HK;
  const preference = window.matchMedia("(prefers-color-scheme: dark)");

  HK.theme = {
    start() {
      const select = document.getElementById("theme-choice");
      const root = document.documentElement;
      const themeColor = document.querySelector('meta[name="theme-color"]');
      const icon = select.closest(".theme-control").querySelector("span");
      const saved = HK.storage.get("theme", "auto");
      select.value = saved === "light" || saved === "dark" ? saved : "auto";

      function apply() {
        const previous = root.dataset.theme;
        const chosen = select.value;
        root.dataset.theme = chosen === "auto" ? (preference.matches ? "dark" : "light") : chosen;
        themeColor.content = getComputedStyle(root).getPropertyValue("--theme-color").trim();
        if (previous !== root.dataset.theme) {
          window.dispatchEvent(new Event("hk:themechange"));
          if (previous && HK.anim?.enabled()) {
            icon.classList.remove("is-flipping");
            void icon.offsetWidth;
            icon.classList.add("is-flipping");
            icon.addEventListener("animationend", () => icon.classList.remove("is-flipping"), { once: true });
          }
        }
      }

      select.addEventListener("change", () => {
        HK.storage.set("theme", select.value);
        apply();
      });
      preference.addEventListener("change", () => {
        if (select.value === "auto") apply();
      });
      apply();
    }
  };
}());
