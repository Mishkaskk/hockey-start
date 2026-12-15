(function () {
  "use strict";
  const HK = window.HK;
  const data = HK.data.cost;
  const prices = HK.data.prices;
  const config = HK.data.config;
  const { element, formatRubles } = HK;
  const byId = id => document.getElementById(id);
  const fields = {
    practices: [0, 14], fee: [0, 10000000], trips: [0, 100], tripCost: [0, 10000000],
    travel: [0, 10000000], age: [5, 16], ice: [0, 10000000], extras: [0, 10000000],
    income: [0, 1000000000]
  };
  const defaults = { section: "public", mode: "minimum", role: "player", practices: 2, trips: 0, age: 8, ice: 0, extras: 0 };
  const presets = data.presets;
  const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
  const scale = (range, factor) => [range[0] * factor, range[1] * factor];
  const formatRange = values => {
    const [low, high] = values.map(value => formatRubles(Math.round(value)));
    return low === high ? low : low + " – " + high;
  };

  function bounded(key, raw) {
    if (raw === "" || raw == null || !Number.isFinite(Number(raw))) return null;
    const [min, max] = fields[key];
    return Math.max(min, Math.min(max, Math.round(Number(raw))));
  }

  function normalize(raw) {
    const settings = { ...defaults };
    if (raw.section === "private") settings.section = "private";
    if (raw.role === "goalie") settings.role = "goalie";
    if (Object.hasOwn(HK.data.gear.modes, raw.mode)) settings.mode = raw.mode;
    for (const key of Object.keys(fields)) {
      if (key !== "income") settings[key] = bounded(key, raw[key]) ?? defaults[key] ?? null;
    }
    return settings;
  }

  function calculate(raw, mixed = {}) {
    const state = normalize(raw);
    const months = config.seasonMonths;
    const costs = prices.recurring;
    const rate = (key, fallback) => state[key] == null ? fallback : [state[key], state[key]];
    const selected = HK.gear.kit(state.role, state.mode);
    const gearPrice = id => HK.gear.priceRange(id, HK.gear.priceCondition(id, state.mode, mixed[id]?.condition));
    const start = selected.map(({ id }) => gearPrice(id)).reduce(add, [0, 0]);
    const seasonWeeks = months * 4;
    const sessions = state.practices * seasonWeeks;
    const parts = [
      scale(rate("fee", costs[state.section]), months), scale(rate("ice", costs.ice), sessions),
      scale(costs.sharpening, Math.ceil(sessions / 8)), scale(rate("travel", costs.travel), months),
      scale(rate("tripCost", costs.trips), state.trips), costs.uniform.slice(0, 2),
      costs.medical.slice(0, 2), rate("extras", costs.camp), scale(costs.supplies, months)
    ];
    const season = parts.reduce(add, [0, 0]);
    const month = scale(season, 1 / months);
    const replacementItems = state.role === "goalie" ? ["goalieSkates", "goalieStick"] : ["skates", "stick"];
    const replaceKit = replacementItems.map(gearPrice).reduce(add, [0, 0]);
    const rateForAge = age => (prices.replacement.find(entry => age <= entry.maxAge) || prices.replacement.at(-1)).frequency;
    const replacement = add(rateForAge(state.age), rateForAge(state.age + 1));
    const threeYears = add(add(start, scale(season, 3)), [replaceKit[0] * replacement[0], replaceKit[1] * replacement[1]]);
    const income = bounded("income", raw.income);
    const share = income > 0 ? scale(month, 100 / income) : null;
    return { start, month, season, threeYears, parts, share };
  }

  function sectionLink(parent, hash, text) {
    const link = element("a", text, parent);
    link.href = hash;
    link.className = "source-link";
  }

  function sectionPrices(parent) {
    const choices = HK.data.choose;
    const block = element("section", undefined, parent);
    block.className = "panel form-stack section-prices";
    element("h2", choices.pricesTitle, block);
    element("p", choices.pricesIntro, block);
    const grid = element("div", undefined, block);
    grid.className = "directory-grid section-price-grid";
    const sources = Object.fromEntries(choices.sources.map(source => [source.id, source]));
    choices.directory.forEach(record => {
      const card = element("article", undefined, grid);
      card.className = "directory-card form-stack";
      element("p", record.category, card).className = "directory-meta";
      element("h3", record.name, card);
      element("p", "Возраст: " + record.age, card);
      element("p", "Стоимость занятий: " + record.sessionPriceText, card);
      const note = record.details.find(([label]) => label === "Цены")?.[1];
      if (note) element("p", note, card);
      record.sourceIds.forEach(id => {
        const source = sources[id];
        if (!source) return;
        HK.sourceLink(source.label, source.url, card);
        element("small", choices.externalNote, card);
      });
    });
  }

  function budgetChecklist(parent) {
    const stored = HK.storage.get("budgetReadiness");
    const checks = data.readiness.map((text, index) => {
      const row = element("label", undefined, parent);
      row.className = "choice";
      const input = element("input", undefined, row);
      input.type = "checkbox";
      input.checked = Array.isArray(stored) && stored[index] === true;
      element("span", text, row);
      return input;
    });
    const output = element("p", undefined, parent);
    output.setAttribute("role", "status");
    const reset = element("button", data.reset, parent);
    reset.className = "secondary";
    reset.type = "button";
    function update(save) {
      const values = checks.map(input => input.checked);
      const count = values.filter(Boolean).length;
      output.textContent = count + " / " + values.length + " · " +
        data.readinessResult[count === values.length ? 2 : count >= 6 ? 1 : 0];
      reset.disabled = !count;
      if (save) HK.storage.set("budgetReadiness", values);
    }
    parent.addEventListener("change", () => update(true));
    reset.addEventListener("click", () => {
      checks.forEach(input => { input.checked = false; });
      update(true);
      checks[0].focus();
    });
    update(false);
  }

  function calculator(parent, examples) {
    const form = element("form", undefined, parent);
    form.className = "form-stack";
    form.addEventListener("submit", event => event.preventDefault());
    const grid = element("div", undefined, form);
    grid.className = "split cost-fields";
    const controls = {};
    const choices = { section: HK.data.choose.types, mode: HK.data.gear.modes, role: { player: data.player, goalie: data.goalie } };
    const fieldOrder = ["section", "mode", "role", "age", "practices", "fee", "trips", "tripCost", "travel", "ice", "extras", "income"];
    let feeHint;
    for (const key of fieldOrder) {
      const group = element("div", undefined, grid);
      const label = element("label", data.fieldLabels[key], group);
      label.className = "stack-label";
      const input = element(choices[key] ? "select" : "input", undefined, label);
      input.name = key;
      controls[key] = input;
      if (choices[key]) {
        Object.entries(choices[key]).forEach(([value, name]) => { element("option", name, input).value = value; });
      } else {
        input.type = "number";
        input.min = fields[key][0];
        input.max = fields[key][1];
        input.inputMode = "numeric";
        input.autocomplete = "off";
      }
      const note = { income: data.privacy, ice: data.optionalHint, extras: data.optionalHint, fee: "" };
      if (Object.hasOwn(note, key)) {
        const hint = element("p", note[key], group);
        hint.id = "cost-hint-" + key;
        input.setAttribute("aria-describedby", hint.id);
        if (key === "fee") feeHint = hint;
      }
    }

    element("p", data.feeEmpty, form);
    element("p", data.seasonLabel + " · " + config.seasonMonths, form);
    const totals = element("dl", undefined, parent);
    totals.className = "budget-totals";
    const values = data.results.map(title => {
      const box = element("div", undefined, totals);
      element("dt", title, box);
      return element("dd", undefined, box);
    });
    element("p", config.priceNote, parent);
    const displayed = [];
    const incomeOutput = element("p", undefined, parent);
    incomeOutput.setAttribute("role", "status");
    const disclaimer = element("p", data.disclaimer, parent);
    element("p", data.method, parent);
    element("h3", data.breakdown, parent);
    element("p", data.chartHint, parent);
    const chart = element("ul", undefined, parent);
    chart.className = "cost-chart";
    const bars = data.parts.map(title => {
      const row = element("li", undefined, chart);
      const caption = element("div", undefined, row);
      element("span", title, caption);
      const text = element("strong", undefined, caption);
      const bar = element("progress", undefined, row);
      bar.setAttribute("aria-hidden", "true");
      return { bar, text };
    });

    const exampleResults = data.examples.map(([name, description], index) => {
      const box = element("article", undefined, examples);
      box.className = "panel form-stack";
      element("h3", name, box);
      element("p", description, box);
      const output = element("p", undefined, box);
      element("p", config.priceNote, box);
      const button = element("button", data.apply, box);
      button.className = "secondary";
      button.type = "button";
      button.setAttribute("aria-label", data.apply + " — " + name);
      button.addEventListener("click", () => {
        fill({ ...defaults, ...presets[index] });
        render(true);
        controls.section.focus();
      });
      return output;
    });

    function fill(settings) {
      const state = normalize(settings);
      Object.keys(state).forEach(key => { controls[key].value = state[key] ?? ""; });
    }

    function render(save) {
      const raw = Object.fromEntries([...Object.entries(controls)].map(([key, input]) => [key, input.value]));
      const state = normalize(raw);
      const mixed = HK.storage.get("gearBudget")?.items || {};
      const { start, month, season, threeYears, parts, share } = calculate(raw, mixed);
      feeHint.textContent = data.feeHint + " · " + formatRange(prices.recurring[state.section]) + ". " + config.priceNote;
      [start, month, season, threeYears].forEach((range, index) => {
        const node = values[index];
        const from = displayed[index] || range.map(() => 0);
        node.setAttribute("aria-label", formatRange(range));
        HK.motion.tween(node, "normal", t => {
          displayed[index] = range.map((value, i) => from[i] + (value - from[i]) * t);
          node.textContent = formatRange(displayed[index]);
        });
      });
      const max = Math.max(1, ...parts.map(range => range[1]));
      bars.forEach(({ bar, text }, index) => {
        const fraction = bar.value / bar.max;
        bar.max = max;
        HK.motion.progress(bar, parts[index][1], fraction * max);
        text.textContent = formatRange(parts[index]);
      });
      incomeOutput.hidden = disclaimer.hidden = !share;
      if (share) {
        const [low, high] = config.budgetThresholds;
        const percent = new Intl.NumberFormat("ru", { maximumFractionDigits: 1 });
        const formatted = share.map(value => percent.format(value) + "%");
        incomeOutput.textContent = data.share + " · " + [...new Set(formatted)].join(" – ") +
          ". " + data.burden[share[1] < low ? 0 : share[1] < high ? 1 : 2];
      } else incomeOutput.textContent = "";
      if (save) HK.storage.set("seasonBudget", state);
      exampleResults.forEach((output, index) => {
        const example = calculate({ ...defaults, ...presets[index] }, mixed);
        output.textContent = data.results.map((label, key) =>
          label + " · " + formatRange([example.start, example.month, example.season, example.threeYears][key])
        ).join("\n");
      });
    }

    form.addEventListener("input", () => render(true));
    form.addEventListener("change", event => {
      const input = event.target;
      if (input.type === "number") {
        input.value = bounded(input.name, input.value) ?? "";
        render(true);
      }
    });
    fill({ ...defaults, ...(HK.storage.get("seasonBudget") || {}) });
    return () => render(false);
  }

  HK.cost = {
    calculate,
    labels() {
      document.querySelectorAll("[data-cost-title]").forEach(node => { node.textContent = data.title; });
      Object.entries({ "cost-home-title": data.homeTitle, "cost-home-text": data.homeText,
        "cost-home-step-title": data.homeStep[0], "cost-home-step-text": data.homeStep[1],
        "cost-gear-notice": data.gearNotice, "cost-gear-total": data.gearTotal, "cost-about": data.about,
        "cost-checked": data.priceSources + " " + config.priceSources.join(", ") + " (" + config.lastPricesCheck + "). " + data.priceCaution + " " + data.priceCoverage
      }).forEach(([id, text]) => { byId(id).textContent = text; });
      const sourceList = byId("about-source-list");
      const priceSourceList = byId("about-price-source-list");
      sourceList.replaceChildren();
      priceSourceList.replaceChildren();
      HK.data.choose.sources.forEach(source => {
        const target = source.id.includes("-prices") ? priceSourceList : sourceList;
        const item = element("li", undefined, target);
        HK.sourceLink(source.label, source.url, item);
        element("small", HK.data.choose.externalNote, item);
        if (source.note) element("small", source.note, item);
      });
      const sectionDate = HK.data.choose.directory[0].checkDate;
      byId("cost-about").textContent = data.about;
      byId("cost-checked").textContent = "Дата проверки сведений о секциях: " + sectionDate + ". Тренер данные не проверял.";
      const coverage = data.priceDate + " · " + config.lastPricesCheck + ". " + data.priceCoverage;
      byId("gear-price-coverage").textContent = coverage;
      sectionLink(byId("cost-basics-link"), "#/cost", data.basicsLink);
      return coverage;
    },
    start(coverage) {
      const page = byId("cost-content");
      sectionPrices(page);
      const intro = element("article", undefined, page);
      intro.className = "panel form-stack";
      element("h2", data.introTitle, intro);
      element("p", data.intro, intro);
      const blocks = data.headings.map(title => {
        const box = element("section", undefined, page);
        box.className = "panel form-stack";
        element("h2", title, box);
        return box;
      });
      const map = element("div", undefined, blocks[0]);
      map.className = "accordion";
      data.articles.forEach(([title, ...parts]) => {
        const detail = element("details", undefined, map);
        detail.className = "panel";
        element("summary", title, detail);
        const body = element("div", undefined, detail);
        body.className = "detail-body";
        const list = element("dl", undefined, body);
        data.columns.forEach((label, i) => {
          element("dt", label, list);
          element("dd", parts[i], list);
        });
        if (parts[4]) sectionLink(body, parts[4], parts[4] === "#/gear" ? HK.data.cost.gearLink : HK.data.cost.chooseLink);
      });
      const examples = element("div", undefined, blocks[2]);
      examples.className = "exercise-grid cost-examples";
      element("p", coverage, blocks[1]);
      const show = calculator(blocks[1], examples);
      [[blocks[3], data.saveTips], [blocks[5], data.limited]].forEach(([block, items]) => {
        const list = element("ul", undefined, block);
        items.forEach(item => element("li", item, list));
      });
      budgetChecklist(blocks[4]);
      return show;
    }
  };
}());
