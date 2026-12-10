(function () {
  "use strict";

  const HK = window.HK = window.HK || {};
  const memory = Object.create(null);
  const prefix = "hk_";
  let storageUnavailable = false;

  function useMemory() {
    if (storageUnavailable) return;
    storageUnavailable = true;
    document.getElementById("storage-notice").textContent = HK.data.config.storageUnavailable;
  }

  HK.storage = {
    get(key, fallback = null) {
      const storageKey = prefix + key;
      if (!storageUnavailable) {
        try {
          const value = window.localStorage.getItem(storageKey);
          if (value === null) delete memory[storageKey];
          else memory[storageKey] = value;
        } catch {
          useMemory();
        }
      }
      try {
        return storageKey in memory ? JSON.parse(memory[storageKey]) : fallback;
      } catch {
        // Повреждённая запись не мешает загрузке страницы.
        return fallback;
      }
    },
    set(key, value) {
      const storageKey = prefix + key;
      let encoded;
      try {
        encoded = JSON.stringify(value);
      } catch {
        return false;
      }
      if (encoded === undefined) return false;

      // В памяти остаются и записи, сделанные до сбоя браузерного хранилища.
      memory[storageKey] = encoded;
      if (!storageUnavailable) {
        try {
          window.localStorage.setItem(storageKey, encoded);
        } catch {
          useMemory();
        }
      }
      return true;
    }
  };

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
        const requested = window.location.hash.slice(2);
        const section = sections.find(item =>
          window.location.hash === "#/" + requested && item.dataset.route === requested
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
        if (moveFocus) {
          section.querySelector("h1").focus({ preventScroll: true });
          window.scrollTo(0, 0);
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
