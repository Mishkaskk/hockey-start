(function () {
  "use strict";

  const HK = window.HK = window.HK || {};
  const names = new Set([
    "puck", "stick", "helmet", "skates", "gloves", "whistle", "trophy",
    "scoreboard", "calendar", "checklist"
  ]);
  const svgNS = "http:" + "//www.w3.org/2000/svg";

  HK.icon = function (name) {
    if (!names.has(name)) return null;
    const svg = document.createElementNS(svgNS, "svg");
    svg.setAttribute("class", "ui-icon");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");
    const use = document.createElementNS(svgNS, "use");
    use.setAttribute("href", "#icon-" + name);
    svg.append(use);
    return svg;
  };
}());
