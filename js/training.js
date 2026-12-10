(function () {
  "use strict";
  const HK = window.HK;
  const data = HK.data.training;
  const { element } = HK;
  const byId = id => document.getElementById(id);

  function addRows(id, rows) {
    const body = byId(id);
    rows.forEach(([title, ...cells]) => {
      const row = element("tr", undefined, body);
      element("th", title, row).scope = "row";
      cells.forEach(value => element("td", value, row));
    });
  }

  HK.training = {
    start() {
      data.lesson.forEach(([time, title, description]) => {
        const item = element("li", undefined, byId("training-lesson"));
        const text = element("div", undefined, item);
        element("h3", title, text);
        element("p", description, text);
        element("span", time, item).className = "lesson-time";
      });

      addRows("training-ages", data.ages);
      addRows("training-week", data.week);

      data.positions.forEach(([title, description]) => {
        const item = element("div", undefined, byId("training-positions"));
        element("dt", title, item);
        element("dd", description, item);
      });

      data.worries.forEach(([title, answer, hash]) => {
        const detail = element("details", undefined, byId("training-worries"));
        detail.className = "panel";
        element("summary", title, detail);
        const body = element("div", undefined, detail);
        body.className = "detail-body";
        element("p", answer, body);
        if (hash) {
          const link = element("a", HK.data.cost.title, body);
          link.href = hash;
          link.className = "source-link";
        }
      });
    }
  };
}());
