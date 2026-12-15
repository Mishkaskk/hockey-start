(function () {
  "use strict";

  const HK = window.HK;

  HK.element = function (tag, content, parent) {
    const node = document.createElement(tag);
    if (content !== undefined) node.textContent = content;
    if (parent) parent.append(node);
    return node;
  };
  HK.sourceLink = function (title, url, parent) {
    const link = HK.element("a", title, parent);
    link.className = "source-link";
    link.href = url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    return link;
  };
  const rubles = new Intl.NumberFormat("ru-RU", {
    style: "currency", currency: "RUB", minimumFractionDigits: 0, maximumFractionDigits: 2
  });
  HK.formatRubles = amount => rubles.format(amount);
  HK.router = {
    start(onRoute) {
      const sections = Array.from(document.querySelectorAll("main [data-route]"));
      const links = Array.from(document.querySelectorAll("#site-nav a"));
      const skip = document.querySelector(".skip");
      const announcer = document.getElementById("route-announcer");
      let currentSection = sections.find(item => !item.hidden) || sections[0];

      function show(moveFocus, animate) {
        let [requested] = window.location.hash.startsWith("#/")
          ? window.location.hash.slice(2).split("/") : [];
        if (requested === "quiz") {
          requested = "profile";
          if (window.location.hash === "#/quiz") window.history.replaceState(null, "", "#/profile");
        }
        const section = sections.find(item =>
          item.dataset.route === requested
        ) || sections[0];
        const hash = "#/" + section.dataset.route;

        const apply = () => {
          sections.forEach(item => { item.hidden = item !== section; });
          links.forEach(link => {
            if (link.hash === hash) link.setAttribute("aria-current", "page");
            else link.removeAttribute("aria-current");
          });
          const heading = section.querySelector("h1");
          document.title = section === sections[0]
            ? HK.data.config.siteName
            : heading.textContent + " | " + HK.data.config.siteName;
          onRoute(section.dataset.route);
          HK.motion.route(section);
          currentSection = section;
          if (moveFocus) {
            window.scrollTo(0, 0);
            heading.focus({ preventScroll: true });
            if (announcer) announcer.textContent = heading.textContent;
          }
        };

        if (animate && (currentSection !== section || HK.motion.hasPendingTransition())) {
          HK.motion.transition(currentSection.dataset.route, section.dataset.route, apply);
        } else apply();
      }

      // Ссылка пропускает меню, сохраняя адрес открытого раздела.
      skip.addEventListener("click", event => {
        event.preventDefault();
        document.getElementById("main").focus();
      });
      window.addEventListener("hashchange", () => show(true, true));
      show(Boolean(window.location.hash), false);
    }
  };
}());
