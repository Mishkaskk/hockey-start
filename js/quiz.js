(function () {
  "use strict";
  const HK = window.HK;
  const data = HK.data.quiz;
  const roles = Object.keys(data.roles);
  const { element } = HK;
  const byId = id => document.getElementById(id);

  function score(answers) {
    const totals = roles.map(role =>
      answers.reduce((sum, answer, index) => sum + data.questions[index][1][answer][1][role], 0)
    );
    const total = totals.reduce((sum, value) => sum + value, 0);
    const ranked = roles.map((role, index) => {
      const percent = 100 * totals[index] / total;
      return { role, percent, rounded: Math.floor(percent) };
    }).sort((a, b) => b.percent - a.percent);

    // Распределяем остаток округления по наибольшим дробным частям.
    const remainderOrder = [...ranked].sort((a, b) => (b.percent - b.rounded) - (a.percent - a.rounded));
    const remaining = 100 - ranked.reduce((sum, item) => sum + item.rounded, 0);
    remainderOrder.slice(0, remaining).forEach(item => { item.rounded += 1; });

    return {
      position: ranked[0].role,
      close: ranked[0].percent - ranked[1].percent < 5,
      allClose: allPositionsClose(ranked.map(item => item.percent)),
      ranked: ranked.map(({ role, rounded }) => ({ role, percent: rounded }))
    };
  }

  function allPositionsClose(percentages) {
    return Array.isArray(percentages) && percentages.length === roles.length &&
      Math.max(...percentages) - Math.min(...percentages) < 3;
  }

  function validResult(result) {
    return Boolean(result && roles.includes(result.position) &&
      Array.isArray(result.ranked) && result.ranked.length === roles.length &&
      new Set(result.ranked.map(item => item && item.role)).size === roles.length &&
      result.ranked.every(item => item && roles.includes(item.role) &&
        Number.isInteger(item.percent) && item.percent >= 0 && item.percent <= 100) &&
      result.ranked.reduce((sum, item) => sum + item.percent, 0) === 100);
  }

  HK.quiz = {
    score,
    allPositionsClose,
    validResult,
    start() {
      const form = byId("quiz-form");
      const resultPanel = byId("quiz-result");
      byId("quiz-result").querySelector("[data-player-card-number]").textContent = data.playerCardNumber;
      const prompt = byId("quiz-prompt");
      const options = byId("quiz-options");
      const back = byId("quiz-back");
      const next = byId("quiz-next");
      let answers = [];
      let index = 0;
      let currentResult = HK.storage.get("quizResult");

      function showQuestion(moveFocus, direction = 1) {
        const [question, entries] = data.questions[index];
        form.hidden = false;
        resultPanel.hidden = true;
        prompt.textContent = question;
        byId("quiz-progress").max = data.questions.length;
        HK.motion.progress(byId("quiz-progress"), index + 1);
        byId("quiz-counter").textContent = data.counter + " " + (index + 1) + " / " + data.questions.length;
        const periodSize = Math.ceil(data.questions.length / 3);
        byId("quiz-period-label").textContent = data.periodLabel + " " + Math.ceil((index + 1) / periodSize) + " / 3";
        options.replaceChildren();
        entries.forEach(([answer], value) => {
          const label = element("label", undefined, options);
          label.className = "choice";
          const input = element("input", undefined, label);
          input.type = "radio";
          input.name = "quiz-answer";
          input.value = value;
          input.checked = answers[index] === value;
          element("span", answer, label);
        });
        back.disabled = index === 0;
        next.disabled = answers[index] === undefined;
        next.textContent = index === data.questions.length - 1 ? "Показать результат" : "Далее";
        if (moveFocus) {
          prompt.focus();
          HK.motion.enter(form.querySelector("fieldset"), direction * 14, 0);
        }
      }

      function showResult(moveFocus) {
        form.hidden = true;
        resultPanel.hidden = false;
        const title = byId("quiz-result-title");
        const primaryRole = data.roles[currentResult.position][0];
        const allClose = currentResult.allClose ?? allPositionsClose(currentResult.ranked.map(item => item.percent));
        title.textContent = allClose ? data.allCloseResult : (currentResult.close ? data.closeResult : primaryRole);
        byId("quiz-match-label").textContent = data.resultMatch;
        const match = currentResult.ranked.find(item => item.role === currentResult.position);
        byId("quiz-match-percent").textContent = (match ? match.percent : 0) + "%";
        const scorePanel = byId("quiz-score");
        scorePanel.replaceChildren();
        currentResult.ranked.forEach(({ role, percent }, rank) => {
          const option = element("div", undefined, scorePanel);
          const [name, description] = data.roles[role];
          element("h3", name + " · " + percent + "%", option);
          const match = element("progress", undefined, option);
          match.max = 100;
          HK.motion.progress(match, percent, 0);
          match.setAttribute("aria-label", name);
          if (rank === 0 || (rank === 1 && currentResult.close)) element("p", description, option);
        });
        byId("quiz-guidance").textContent = data.guidance;
        if (moveFocus) title.focus();
      }

      options.addEventListener("change", event => {
        answers[index] = Number(event.target.value);
        next.disabled = false;
      });
      back.addEventListener("click", () => {
        if (index === 0) return;
        index -= 1;
        showQuestion(true, -1);
      });
      form.addEventListener("submit", event => {
        event.preventDefault();
        if (answers[index] === undefined) return;
        if (index < data.questions.length - 1) {
          index += 1;
          showQuestion(true);
          return;
        }
        currentResult = score(answers);
        HK.storage.set("quizResult", currentResult);
        showResult(true);
      });
      byId("quiz-restart").addEventListener("click", () => {
        answers = [];
        index = 0;
        showQuestion(true);
      });
      const printButton = byId("quiz-print");
      printButton.textContent = data.printCard;
      printButton.addEventListener("click", () => {
        const clearPrintMode = () => document.body.classList.remove("print-player-card");
        document.body.classList.add("print-player-card");
        window.addEventListener("afterprint", clearPrintMode, { once: true });
        window.print();
      });
      byId("quiz-profile").addEventListener("click", () => {
        HK.profile.useQuizPosition(currentResult.position);
      });

      if (validResult(currentResult)) showResult(false);
      else showQuestion(false);
    }
  };
}());
