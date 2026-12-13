(function () {
  "use strict";
  const HK = window.HK;
  const data = HK.data.comfort;
  const { element, storage } = HK;
  const byId = id => document.getElementById(id);
  const count = 10;
  const shuffle = values => {
    const result = [...values];
    for (let i = result.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
  };

  function button(parent, text, action) {
    const node = element("button", text, parent);
    node.type = "button";
    node.className = "secondary";
    node.addEventListener("click", action);
    return node;
  }

  function quizRound() {
    const terms = HK.data.basics.terms;
    const bank = data.groups.flatMap(group => group.map(index => {
      const [term, definition] = terms[index];
      return [definition, [term, ...group.filter(other => other !== index).map(other => terms[other][0])], definition];
    })).concat(data.extra);
    return shuffle(bank).slice(0, count);
  }

  function trivia() {
    const root = byId("hockey-trivia");
    element("h2", data.title, root);
    const best = element("p", undefined, root);
    const stage = element("div", undefined, root);
    stage.className = "form-stack";
    const feedback = element("p", undefined, root);
    feedback.setAttribute("role", "status");
    const controls = element("div", undefined, root);
    let questions, index, score;

    function updateBest() {
      const value = storage.get("triviaBest");
      best.textContent = Number.isInteger(value) ? data.best + " · " + value + " " + data.of + " " + count : data.noBest;
    }

    function start() {
      questions = quizRound();
      index = score = 0;
      show();
    }

    function show() {
      stage.replaceChildren();
      controls.replaceChildren();
      feedback.textContent = "";
      const [prompt, choices, explanation] = questions[index];
      const heading = element("h3", data.question + " " + (index + 1) + " " + data.of + " " + count, stage);
      heading.tabIndex = -1;
      element("p", prompt, stage);
      const answers = element("div", undefined, stage);
      answers.className = "form-stack trivia-answers";
      shuffle(choices).forEach(choice => {
        button(answers, choice, () => {
          const correct = choice === choices[0];
          if (correct) score += 1;
          const next = button(controls, index + 1 === count ? data.finish : data.next, () => {
            index += 1;
            if (index < count) show();
            else {
              storage.set("triviaBest", Math.max(score, storage.get("triviaBest") || 0));
              stage.replaceChildren();
              controls.replaceChildren();
              feedback.textContent = data.score + " · " + score + " " + data.of + " " + count;
              updateBest();
              button(controls, data.again, start).focus();
            }
          });
          next.focus();
          answers.querySelectorAll("button").forEach(option => { option.disabled = true; });
          feedback.textContent = (correct ? data.correct : data.incorrect + " " + data.answer + " — " + choices[0] + ".") + " " + explanation;
        });
      });
      heading.focus();
    }

    updateBest();
    button(controls, data.start, start);
  }

  function select(label, options, key, container, onChange) {
    label.textContent = container;
    const input = element("select", undefined, label);
    Object.entries(options).forEach(([value, name]) => { element("option", name, input).value = value; });
    const saved = storage.get(key);
    input.value = Object.hasOwn(options, saved) ? saved : Object.keys(options)[0];
    input.addEventListener("change", () => {
      storage.set(key, input.value);
      onChange(input.value);
    });
    onChange(input.value);
  }

  function refreshQuestions() {
    const list = byId("unanswered-list");
    const questions = storage.get("unansweredQuestions", []);
    list.replaceChildren();
    questions.forEach(text => element("li", text, list));
    byId("unanswered-empty").hidden = questions.length > 0;
    byId("unanswered-download").disabled = questions.length === 0;
    byId("unanswered-clear").disabled = questions.length === 0;
  }

  function unanswered() {
    const root = byId("unanswered-questions");
    element("h2", data.unanswered, root);
    element("p", data.local, root);
    element("p", data.empty, root).id = "unanswered-empty";
    element("ul", undefined, root).id = "unanswered-list";
    const controls = element("div", undefined, root);
    controls.className = "actions";
    button(controls, data.download, () => {
      const url = URL.createObjectURL(new Blob([storage.get("unansweredQuestions", []).join("\n")], { type: "text/plain;charset=utf-8" }));
      const anchor = element("a", undefined, document.body);
      anchor.href = url;
      anchor.download = "hockey-start-questions.txt";
      anchor.click();
      anchor.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }).id = "unanswered-download";
    button(controls, data.clear, () => {
      storage.set("unansweredQuestions", []);
      refreshQuestions();
      status.textContent = data.cleared;
      status.focus();
    }).id = "unanswered-clear";
    const status = element("p", undefined, root);
    status.tabIndex = -1;
    status.setAttribute("role", "status");
    refreshQuestions();
  }

  HK.comfort = {
    refreshQuestions, trivia, quizRound,
    summary(parent) {
      const best = storage.get("triviaBest");
      element("p", Number.isInteger(best) ? data.best + " · " + best + " " + data.of + " " + count : data.noBest, parent);
      element("p", data.textLabel + " · " + (data.sizes[storage.get("textSize")] || data.sizes.normal), parent);
      element("p", data.audienceLabel + " · " + (data.audiences[storage.get("homeAudience")] || data.audiences.all), parent);
      element("a", data.title, parent).href = "#/basics/hockey-trivia";
      element("a", data.audienceLabel, parent).href = "#/home/home-audience";
    },
    start() {
      unanswered();
      document.querySelectorAll("[data-comfort-about]").forEach(node => { node.textContent = data.about; });
      select(byId("text-settings"), data.sizes, "textSize", data.textLabel, value => {
        document.documentElement.dataset.textSize = value;
        window.dispatchEvent(new Event("resize"));
      });
      const cards = byId("audience-cards");
      for (const [mode, entries] of Object.entries({ child: data.child, parent: data.parent })) {
        for (const [title, route] of entries) {
          const link = element("a", title, cards);
          link.href = "#/" + route;
          link.dataset.audience = mode;
          link.className = "card audience-card";
        }
      }
      select(byId("audience-settings"), data.audiences, "homeAudience", data.audienceLabel, value => {
        byId("home-default-cards").hidden = value !== "all";
        cards.querySelectorAll("a").forEach(link => { link.hidden = value !== "all" && link.dataset.audience !== value; });
      });
    }
  };
}());
