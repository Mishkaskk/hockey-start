(function () {
  "use strict";

  const HK = window.HK;

  HK.nav = {
    start() {
      const button = document.querySelector(".menu-button");
      const nav = document.getElementById("site-nav");
      const desktop = window.matchMedia("(min-width: 72rem)");

      function toggle(open) {
        button.setAttribute("aria-expanded", String(open));
        nav.classList.toggle("is-open", open);
      }

      button.addEventListener("click", () => toggle(button.getAttribute("aria-expanded") !== "true"));
      nav.addEventListener("click", event => {
        const link = event.target.closest("a");
        if (!link || button.getAttribute("aria-expanded") !== "true") return;
        toggle(false);
        if (link.hash === window.location.hash) {
          document.querySelector("main section:not([hidden]) h1").focus();
        }
      });
      document.addEventListener("keydown", event => {
        if (event.key === "Escape" && button.getAttribute("aria-expanded") === "true") {
          toggle(false);
          button.focus();
        }
      });
      desktop.addEventListener("change", () => toggle(false));

      return () => toggle(false);
    }
  };
}());
