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

      function show(moveFocus) {
        const [requested, targetId] = window.location.hash.startsWith("#/")
          ? window.location.hash.slice(2).split("/") : [];
        const section = sections.find(item =>
          item.dataset.route === requested
        ) || sections[0];
        const hash = "#/" + section.dataset.route;

        sections.forEach(item => { item.hidden = item !== section; });
        links.forEach(link => {
          if (link.hash === hash) link.setAttribute("aria-current", "page");
          else link.removeAttribute("aria-current");
        });
        document.title = section === sections[0]
          ? HK.data.config.siteName
          : section.querySelector("h1").textContent + " | " + HK.data.config.siteName;

        onRoute(section.dataset.route);
        HK.motion.route(section);
        if (moveFocus) {
          const target = targetId && document.getElementById(targetId);
          if (target && section.contains(target) && target.hasAttribute("tabindex")) {
            target.focus({ preventScroll: true });
            target.scrollIntoView();
          } else {
            section.querySelector("h1").focus({ preventScroll: true });
            window.scrollTo(0, 0);
          }
        }
      }

      // Ссылка пропускает меню, сохраняя адрес открытого раздела.
      skip.addEventListener("click", event => {
        event.preventDefault();
        document.getElementById("main").focus();
      });
      window.addEventListener("hashchange", () => show(true));
      show(Boolean(window.location.hash));
    }
  };
}());
