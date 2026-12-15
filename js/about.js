(function () {
  "use strict";
  const HK = window.HK;
  const data = HK.data.about;

  HK.about = {
    start() {
      document.querySelector('[data-about-title="protocol"]').textContent = data.protocolTitle;
      document.querySelector('[data-about-title="howTo"]').textContent = data.howToTitle;
      Object.entries(data.labels).forEach(([key, text]) => {
        document.querySelector('[data-about-label="' + key + '"]').textContent = text;
      });
      document.getElementById("about-goal").textContent = data.goal;
      document.getElementById("about-project-type").textContent = data.projectType;
      document.getElementById("about-problem").textContent = data.problem;
      document.getElementById("about-product").textContent = data.product;
      const stages = document.getElementById("about-stages");
      data.stages.forEach(stage => HK.element("li", stage, stages));
      data.howTo.forEach(([title, detail]) => {
        const row = HK.element("li", undefined, document.getElementById("about-howto"));
        HK.element("strong", title + ". ", row);
        HK.element("span", detail, row);
      });
    }
  };
}());
