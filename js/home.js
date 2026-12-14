(function () {
  "use strict";
  const HK = window.HK;
  const data = HK.data.home;
  const element = HK.element;

  HK.home = {
    start() {
      document.querySelector("[data-new-player-cta]").textContent = data.newbie;
      document.querySelector("[data-home-jersey]").textContent = data.sectionNumber;
      document.querySelector("[data-home-scoreboard-title]").textContent = data.scoreboardTitle;
      document.querySelector("[data-home-shortcuts-title]").textContent = data.shortcutsTitle;
      document.getElementById("home-start-title").textContent = data.startTitle;

      const stats = [
        document.querySelectorAll("main [data-route]").length,
        HK.data.kb.records.length,
        HK.data.profile.skills.reduce((sum, skill) => sum + skill[2].length, 0),
        HK.data.basics.terms.length
      ];
      const scoreboard = document.getElementById("home-scoreboard");
      data.stats.forEach(([label, href, icon], index) => {
        const row = element("div", undefined, scoreboard);
        row.className = "scoreboard-cell";
        const term = element("dt", label, row);
        term.prepend(HK.icon(icon));
        const value = element("dd", undefined, row);
        const link = element("a", HK.anim?.enabled() ? "0" : String(stats[index]), value);
        link.href = href;
        if (HK.anim) HK.anim.countUp(link, stats[index], 750);
      });

      const shortcuts = document.getElementById("home-shortcuts");
      data.shortcuts.forEach(([title, description, href, icon]) => {
        const card = element("a", undefined, shortcuts);
        card.className = "card home-shortcut";
        card.href = href;
        const badge = element("span", undefined, card);
        badge.className = "card-icon";
        badge.append(HK.icon(icon));
        element("h3", title, card);
        element("p", description, card);
        const arrow = element("span", "↗", card);
        arrow.className = "arrow";
        arrow.setAttribute("aria-hidden", "true");
      });

      const audience = document.querySelector("#audience-settings select");
      const title = document.getElementById("home-start-title");
      const text = document.getElementById("home-start-text");
      const link = document.getElementById("home-start-link");
      function updateStart() {
        const entry = data.audiences[audience.value] || data.audiences.all;
        title.textContent = entry[0];
        text.textContent = entry[1];
        link.href = entry[2];
        link.textContent = entry[3];
      }
      audience.addEventListener("change", updateStart);
      updateStart();
    }
  };
}());
