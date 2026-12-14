(function () {
  "use strict";
  const HK = window.HK;
  const data = HK.data.basics;
  const { element } = HK;
  const byId = id => document.getElementById(id);

  function fillTable(id, rows) {
    rows.forEach(([heading, ...cells]) => {
      const row = element("tr", undefined, byId(id));
      element("th", heading, row).scope = "row";
      cells.forEach(cell => element("td", cell, row));
    });
  }

  function buildSurvey() {
    const form = byId("basics-survey");
    data.survey.forEach(([question, answers], index) => {
      const group = element("fieldset", undefined, byId("basics-survey-questions"));
      element("legend", question, group);
      answers.forEach((answer, value) => {
        const label = element("label", undefined, group);
        label.className = "choice";
        const input = element("input", undefined, label);
        input.type = "radio";
        input.name = "question-" + index;
        input.value = value;
        input.required = true;
        element("span", answer, label);
      });
    });
    form.addEventListener("change", () => { byId("basics-advice").textContent = ""; });
    form.addEventListener("submit", event => {
      event.preventDefault();
      const answers = [...new FormData(form).values()];
      const commercial = answers.filter(answer => answer === "1").length;
      byId("basics-advice").textContent = data.advice[commercial === 2 ? 2 : Number(commercial > 2)];
    });
  }

  function buildChecklist() {
    const saved = HK.basics.readSteps();
    const checkboxes = data.steps.map((step, index) => {
      const label = element("label", undefined, byId("basics-steps"));
      label.className = "choice";
      const input = element("input", undefined, label);
      input.type = "checkbox";
      input.checked = Array.isArray(saved) && saved[index] === true;
      element("span", step, label);
      return input;
    });

    function update(save) {
      const values = checkboxes.map(input => input.checked);
      const completed = values.filter(Boolean).length;
      byId("steps-progress").value = completed;
      byId("steps-count").textContent = completed + " / " + values.length;
      byId("steps-reset").disabled = completed === 0;
      const next = values.indexOf(false);
      const [text, hash, label] = next < 0 ? [data.progressComplete] : data.nextSteps[next];
      byId("steps-next-text").textContent = text;
      const link = byId("steps-next-link");
      link.hidden = !hash;
      if (hash) {
        link.href = hash;
        link.textContent = label;
      }
      if (save && completed === values.length && HK.anim) HK.anim.confetti();
      if (save) HK.storage.set("beginnerSteps", values);
    }

    byId("basics-steps").addEventListener("change", () => update(true));
    byId("steps-reset").addEventListener("click", () => {
      checkboxes.forEach(input => { input.checked = false; });
      update(true);
      checkboxes[0].focus();
    });
    update(false);
  }

  function buildDictionary() {
    const entries = data.terms.map(([term, definition]) => {
      const entry = element("div", undefined, byId("terms-list"));
      const token = element("dt", term, entry);
      token.prepend(HK.icon("puck"));
      element("dd", definition, entry);
      return entry;
    });
    const normalize = value => value.toLocaleLowerCase("ru").replace(/ё/g, "е").trim();
    byId("terms-search").addEventListener("input", event => {
      const query = normalize(event.target.value);
      entries.forEach(entry => {
        entry.hidden = !normalize(entry.firstElementChild.textContent).includes(query) &&
          !normalize(entry.lastElementChild.textContent).includes(query);
      });
      byId("terms-empty").hidden = entries.some(entry => !entry.hidden);
    });
  }

  HK.basics = {
    readSteps() {
      const saved = HK.storage.get("beginnerSteps");
      if (Array.isArray(saved) && saved.length === data.steps.length - 1) {
        const migrated = saved.slice();
        migrated.splice(data.budgetStepIndex, 0, false);
        HK.storage.set("beginnerSteps", migrated);
        return migrated;
      }
      return saved;
    },
    start() {
      const periodBoard = byId("basics-period-board");
      periodBoard.setAttribute("aria-label", data.periodsLabel);
      [...periodBoard.children].forEach((card, index) => {
        const period = data.periods[index];
        card.href = period[3];
        card.children[0].textContent = period[0];
        card.children[1].textContent = period[1];
        card.children[2].textContent = period[2];
      });
      data.rules.forEach(rule => element("p", rule, byId("basics-rules")));
      data.terms.slice(0, 5).forEach(([term, definition]) => {
        element("dt", term, byId("basics-key-terms"));
        element("dd", definition, byId("basics-key-terms"));
      });
      byId("basics-readiness").textContent = data.readiness;
      fillTable("basics-ages", data.ages);
      fillTable("basics-comparison", data.comparison);
      data.budgetSteps.forEach(step => element("li", step, byId("basics-budget")));
      data.privateSteps.forEach(step => element("li", step, byId("basics-private")));
      buildSurvey();
      buildChecklist();
      buildDictionary();
    }
  };
}());
