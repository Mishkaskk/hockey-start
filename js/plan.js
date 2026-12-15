(function () {
  "use strict";
  const HK = window.HK;
  const data = HK.data.plan;
  const { element, storage } = HK;
  const byId = id => document.getElementById(id);
  const object = value => Boolean(value && typeof value === "object" && !Array.isArray(value));
  const position = value => Object.hasOwn(HK.data.profile.benchmarks, value);
  const scores = value => Array.isArray(value) && value.length === 8 &&
    value.every(score => Number.isInteger(score) && score >= 1 && score <= 10);
  const money = value => value == null || (Number.isFinite(value) && value >= 0 && value <= 10000000);
  const checks = lengths => value => Array.isArray(value) && lengths.includes(value.length) &&
    value.every(flag => typeof flag === "boolean");
  const validators = {
    familyChecklist0: checks([HK.data.family.lists[0][1].length]),
    familyChecklist1: checks([HK.data.family.lists[1][1].length]),
    fitMeasurements: HK.family.measurements,
    practiceWeek: HK.family.validWeek,
    textSize: value => Object.hasOwn(HK.data.comfort.sizes, value),
    homeAudience: value => Object.hasOwn(HK.data.comfort.audiences, value),
    triviaBest: value => Number.isInteger(value) && value >= 0 && value <= 10,
    unansweredQuestions: value => Array.isArray(value) && value.length <= 50 &&
      value.every(question => typeof question === "string" && question.length <= 300),
    theme: value => ["auto", "dark", "light"].includes(value),
    animationsEnabled: value => typeof value === "boolean",
    transitionAnimations: value => typeof value === "boolean",
    beginnerSteps: checks([6, 7]),
    budgetReadiness: checks([HK.data.cost.readiness.length]),
    profile: value => object(value) && typeof value.name === "string" && Number.isInteger(value.age) &&
      value.age >= 5 && value.age <= 16 && position(value.position) && scores(value.values) &&
      Array.isArray(value.history) && value.history.length <= 12 && value.history.every(entry =>
        object(entry) && Number.isFinite(Date.parse(entry.date)) && position(entry.position) && scores(entry.values)),
    chatHistory: value => Array.isArray(value) && value.length <= 40 && value.every(message =>
      object(message) && ["user", "bot"].includes(message.role) && typeof message.text === "string"),
    sectionPlanner: value => object(value) && Number.isInteger(value.active) &&
      Array.isArray(value.sections) && value.sections.length <= 3 && value.sections.every(section =>
        object(section) && Number.isInteger(section.id) && typeof section.name === "string" &&
        typeof section.notes === "string" && Object.hasOwn(HK.data.choose.types, section.type) &&
        money(section.price)),
    gearBudget: value => object(value) && Object.hasOwn(HK.data.gear.modes, value.mode) &&
      ["player", "goalie"].includes(value.role) && object(value.items) &&
      Object.values(value.items).every(item => object(item) && money(item.paid) &&
        (item.bought === undefined || typeof item.bought === "boolean") &&
        (item.condition === undefined || ["new", "used"].includes(item.condition))),
    seasonBudget: value => object(value) && Object.keys(value).every(key =>
      ["section", "mode", "role"].includes(key) ? typeof value[key] === "string" :
        ["practices", "fee", "trips", "tripCost", "travel", "age", "ice", "extras"].includes(key) && money(value[key]))
  };
  // Запрещаем служебные свойства и чрезмерную вложенность даже в незнакомых ключах.
  function safeTree(value, depth = 0) {
    return depth <= 12 && (!value || typeof value !== "object" ||
      Object.entries(value).every(([key, child]) =>
        !["__proto__", "constructor", "prototype"].includes(key) && safeTree(child, depth + 1)));
  }

  function parse(text) {
    const file = JSON.parse(text);
    if (!object(file) || Object.keys(file).length !== 2 ||
      typeof file.exportedAt !== "string" || !Number.isFinite(Date.parse(file.exportedAt)) ||
      !object(file.data) || !Number.isInteger(file.data.hk_schema_version) ||
      file.data.hk_schema_version < 1 || file.data.hk_schema_version > storage.version || !safeTree(file.data)) {
      throw new Error(data.invalid);
    }
    const values = { ...file.data };
    delete values.hk_quizResult;
    if (object(values.hk_sectionPlanner)) {
      values.hk_sectionPlanner = { ...values.hk_sectionPlanner };
      delete values.hk_sectionPlanner.generalRatings;
      if (Array.isArray(values.hk_sectionPlanner.sections)) {
        values.hk_sectionPlanner.sections = values.hk_sectionPlanner.sections.map(section => {
          if (!object(section)) return section;
          const clean = { ...section };
          delete clean.ratings;
          return clean;
        });
      }
    }
    values.hk_schema_version = storage.version;
    for (const [key, value] of Object.entries(values)) {
      if (!/^hk_[A-Za-z0-9_]+$/.test(key)) throw new Error(data.invalid);
      const name = key.slice(3);
      if (name !== "schema_version" && !Object.hasOwn(validators, name)) throw new Error(data.invalid);
      if (Object.hasOwn(validators, name) && !validators[name](value)) throw new Error(data.invalid);
    }
    return values;
  }

  function link(parent, route, text) {
    const anchor = element("a", text, parent);
    anchor.className = "source-link";
    anchor.href = "#/" + route;
  }

  function button(parent, text, handler) {
    const control = element("button", text, parent);
    control.type = "button";
    control.className = "secondary";
    control.addEventListener("click", handler);
    return control;
  }

  function backupText(exportedAt) {
    return JSON.stringify({ exportedAt, data: storage.snapshot() }, null, 2);
  }

  function download() {
    const exportedAt = new Date().toISOString();
    const blob = new Blob([backupText(exportedAt)],
      { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = element("a", undefined, document.body);
    anchor.href = url;
    anchor.download = "hockey-start-данные-" + exportedAt.slice(0, 10) + ".json";
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function describe(values) {
    return Object.keys(values).filter(key => key !== "hk_schema_version")
      .map(key => data.labels[key.slice(3)] || key).join(", ") || data.none;
  }

  function dataControls(parent) {
    parent.classList.add("form-stack");
    element("h2", data.data, parent);
    const actions = element("div", undefined, parent);
    actions.className = "actions";
    button(actions, data.download, download);
    const label = element("label", data.upload, parent);
    const file = element("input", undefined, label);
    file.setAttribute("aria-label", data.upload);
    file.type = "file";
    file.accept = ".json,application/json";
    const prompt = element("div", undefined, parent);
    prompt.className = "panel form-stack";
    prompt.hidden = true;
    const message = element("p", undefined, prompt);
    message.tabIndex = -1;
    const status = element("p", undefined, parent);
    status.setAttribute("role", "status");
    let payload;
    let returnFocus;
    let generation = 0;

    function ask(value, text, control) {
      payload = value;
      returnFocus = control;
      message.textContent = text + " " + data.restart;
      prompt.hidden = false;
      message.focus();
    }

    const remove = button(actions, data.remove, () => {
      generation += 1;
      status.textContent = "";
      ask({}, data.erase, remove);
    });
    const confirmActions = element("div", undefined, prompt);
    confirmActions.className = "actions";
    button(confirmActions, data.apply, () => {
      if (storage.replace(payload)) location.reload();
      else {
        prompt.hidden = true;
        status.textContent = data.unavailable;
        returnFocus.focus();
      }
    });
    button(confirmActions, data.cancel, () => {
      prompt.hidden = true;
      payload = null;
      returnFocus.focus();
    });

    label.className = "plan-upload";
    file.addEventListener("change", () => {
      const selected = file.files[0];
      file.value = "";
      const request = ++generation;
      prompt.hidden = true;
      status.textContent = "";
      if (!selected) return;
      if (selected.size > 1024 * 1024) {
        status.textContent = data.large;
        return;
      }
      const reader = new FileReader();
      reader.addEventListener("load", () => {
        if (request !== generation) return;
        try {
          const value = parse(reader.result);
          ask(value, data.replace + " " + data.current + ": " + describe(storage.snapshot()) +
            ". " + data.incoming + ": " + describe(value) + ".", file);
        } catch { status.textContent = data.invalid; }
      });
      reader.addEventListener("error", () => {
        if (request === generation) status.textContent = data.invalid;
      });
      reader.readAsText(selected);
    });
  }

  let redraw = () => {};

  function render() {
    const root = byId("plan-summary");
    root.replaceChildren();
    redraw = () => {};
    function card(title) {
      const panel = element("article", undefined, root);
      panel.className = "panel form-stack";
      element("h2", title, panel);
      return panel;
    }

    const profile = storage.get("profile");
    const player = card(data.profile);
    if (profile && scores(profile.values) && position(profile.position)) {
      if (profile.name) element("p", profile.name, player);
      element("p", data.years + ": " + profile.age + " · " + HK.data.profile.positions[profile.position][0], player);
      const benchmark = HK.data.profile.benchmarks[profile.position];
      const canvas = element("canvas", undefined, player);
      canvas.className = "plan-radar";
      canvas.setAttribute("role", "img");
      canvas.setAttribute("aria-label", data.radar);
      const legend = element("p", undefined, player);
      legend.className = "radar-legend";
      element("span", HK.data.profile.current, legend);
      element("span", HK.data.profile.benchmark, legend);
      const list = element("ul", undefined, player);
      HK.data.profile.skills.forEach(([skill], i) => {
        element("li", skill + ": " + profile.values[i] + " / " + benchmark[i], list);
      });
      element("h3", data.gaps, player);
      const gaps = HK.profile.getGaps(profile.values, benchmark);
      if (!gaps.length) element("p", HK.data.profile.balanced, player);
      else {
        element("p", HK.data.profile.exerciseNote, player);
        gaps.forEach(({ index }) => {
          const [name, , tasks] = HK.data.profile.skills[index];
          element("h3", name, player);
          const exercises = element("ul", undefined, player);
          tasks.forEach(task => element("li", task, exercises));
        });
      }
      redraw = (print = false) => HK.profile.drawRadar(profile.values, benchmark, canvas, print);
      redraw();
    } else link(player, "profile", data.profileEmpty);

    const planner = storage.get("sectionPlanner");
    const section = card(data.section);
    const selected = planner?.sections?.find(item => item.id === planner.active);
    if (selected) {
      element("h3", selected.name, section);
      link(section, "choose", data.sectionEmpty);
    } else link(section, "choose", data.sectionEmpty);

    const gear = storage.get("gearBudget");
    const budget = card(data.budget);
    if (gear && Object.hasOwn(HK.data.gear.modes, gear.mode)) {
      const items = gear.items || {};
      const kit = HK.gear.kit(gear.role, gear.mode);
      const bought = HK.gear.kit(gear.role, "new").filter(({ id }) => items[id]?.bought);
      const remaining = kit.filter(({ id }) => !items[id]?.bought);
      const total = HK.gear.calculateBudget(gear.role, gear.mode, items).remaining;
      element("p", data.bought + ": " + (bought.map(item => item.name).join(", ") || data.none), budget);
      element("p", data.remaining + ": " + total.map(HK.formatRubles).join(" – "), budget);
      element("p", data.priority + ": " + (remaining.filter(item => item.first).map(item => item.name).join(", ") || data.none), budget);
      element("p", HK.data.config.priceNote, budget);
    } else link(budget, "gear", data.gearEmpty);

    HK.comfort.summary(card(HK.data.comfort.planTitle));
    HK.family.summary(card(HK.data.family.heading));
    const steps = card(data.steps);
    const saved = HK.basics.readSteps();
    if (Array.isArray(saved)) {
      const list = element("ul", undefined, steps);
      HK.data.basics.steps.forEach((text, index) =>
        element("li", (saved[index] ? data.done : data.todo) + " · " + text, list));
    } else link(steps, "basics", data.stepsEmpty);
  }

  HK.plan = {
    backupText,
    parse,
    render,
    start() {
      document.querySelectorAll("[data-plan-link]").forEach(node => { node.textContent = data.title; });
      document.querySelectorAll("[data-my-data]").forEach(dataControls);
      button(byId("plan-print"), data.print, () => window.print());
      window.addEventListener("resize", () => redraw());
      window.addEventListener("hk:themechange", () => redraw());
      window.addEventListener("beforeprint", () => {
        if (location.hash !== "#/plan") return;
        document.documentElement.classList.add("printing-plan");
        redraw(true);
      });
      window.addEventListener("afterprint", () => {
        document.documentElement.classList.remove("printing-plan");
        redraw();
      });
    }
  };
}());
