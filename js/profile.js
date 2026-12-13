(function () {
  "use strict";
  const HK = window.HK;
  const data = HK.data.profile;
  const { element } = HK;
  const byId = id => document.getElementById(id);
  const dateFormat = new Intl.DateTimeFormat("ru", { dateStyle: "medium", timeStyle: "short" });
  const isPosition = position => Object.prototype.hasOwnProperty.call(data.benchmarks, position);
  const historyLimit = 12;
  let applyQuizPosition;
  let pendingQuizPosition;

  function drawRadar(values, benchmark, canvas = byId("profile-radar"), printing = false) {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (!width || !height) return;
    const context = canvas.getContext("2d");
    if (!context) return;

    const styles = getComputedStyle(printing ? document.documentElement : canvas);
    const color = name => styles.getPropertyValue(printing ? name.replace("--chart-", "--print-chart-") : name).trim();
    const axisColor = color("--chart-grid");
    const textColor = color("--chart-text");
    const ratio = window.devicePixelRatio || 1;
    const pixelWidth = Math.round(width * ratio);
    const pixelHeight = Math.round(height * ratio);
    if (canvas.width !== pixelWidth) canvas.width = pixelWidth;
    if (canvas.height !== pixelHeight) canvas.height = pixelHeight;
    context.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
    context.clearRect(0, 0, width, height);

    const centerX = width / 2;
    const centerY = height / 2;
    const radius = Math.max(12, Math.min(centerX - 72, centerY - 25));
    const angles = data.skills.map((_, index) => -Math.PI / 2 + index * 2 * Math.PI / data.skills.length);

    function point(index, distance) {
      return [
        centerX + Math.cos(angles[index]) * distance,
        centerY + Math.sin(angles[index]) * distance
      ];
    }

    function polygon(radii, stroke, fill) {
      context.beginPath();
      radii.forEach((value, index) => {
        const [x, y] = point(index, value);
        if (index === 0) context.moveTo(x, y);
        else context.lineTo(x, y);
      });
      context.closePath();
      context.strokeStyle = stroke;
      if (fill) {
        context.fillStyle = fill;
        context.fill();
      }
      context.stroke();
    }

    context.lineWidth = 1;
    for (let level = 1; level <= 5; level += 1) {
      polygon(angles.map(() => radius * level / 5), axisColor);
    }
    context.font = "600 12px system-ui, sans-serif";
    context.textBaseline = "middle";
    angles.forEach((angle, index) => {
      const [x, y] = point(index, radius);
      context.beginPath();
      context.moveTo(centerX, centerY);
      context.lineTo(x, y);
      context.strokeStyle = axisColor;
      context.stroke();

      const text = data.skills[index][1];
      const textWidth = context.measureText(text).width;
      const [labelX, labelY] = point(index, radius + 12);
      const shift = Math.cos(angle) > .3 ? 0 : Math.cos(angle) < -.3 ? textWidth : textWidth / 2;
      context.fillStyle = textColor;
      context.fillText(text, Math.max(2, Math.min(width - textWidth - 2, labelX - shift)), labelY);
    });

    context.lineWidth = 2;
    if (benchmark) {
      context.setLineDash([5, 3]);
      polygon(benchmark.map(value => value * radius / 10), color("--chart-reference"), color("--chart-reference-fill"));
      context.setLineDash([]);
    }
    polygon(values.map(value => value * radius / 10), color("--chart-value"), color("--chart-value-fill"));
  }

  function buildSliders() {
    return data.skills.map(([skill], index) => {
      const wrapper = element("div", undefined, byId("profile-sliders"));
      wrapper.className = "slider";
      const head = element("div", undefined, wrapper);
      head.className = "slider-heading";
      const label = element("label", skill, head);
      const input = element("input", undefined, wrapper);
      input.id = "profile-skill-" + index;
      label.htmlFor = input.id;
      const output = element("output", undefined, head);
      output.htmlFor = input.id;
      input.type = "range";
      input.min = 1;
      input.max = 10;
      input.value = 5;
      return { input, output };
    });
  }

  function getGaps(values, benchmark) {
    return benchmark.map((goal, index) => ({ index, gap: goal - values[index] }))
      .filter(({ gap }) => gap > 0).sort((a, b) => b.gap - a.gap).slice(0, 3);
  }
  function renderAdvice(values, benchmark) {
    const target = byId("profile-advice");
    target.replaceChildren();
    if (!benchmark) {
      element("p", data.noPosition, target);
      return;
    }
    const gaps = getGaps(values, benchmark);
    if (!gaps.length) {
      element("p", data.balanced, target);
      return;
    }
    element("p", data.exerciseNote, target);
    const list = element("div", undefined, target);
    list.className = "exercise-grid";
    gaps.forEach(({ index, gap }) => {
      const [skill, , exercises] = data.skills[index];
      const card = element("div", undefined, list);
      element("h3", skill, card);
      element("p", data.gap + ": " + gap, card);
      const items = element("ul", undefined, card);
      exercises.forEach(exercise => element("li", exercise, items));
    });
  }

  function readHistory(saved) {
    if (!saved || !Array.isArray(saved.history)) return [];
    return saved.history.filter(entry => entry && Number.isFinite(Date.parse(entry.date)) &&
      Array.isArray(entry.values) && entry.values.length === data.skills.length &&
      entry.values.every(value => Number.isInteger(value) && value >= 1 && value <= 10))
      .slice(-historyLimit);
  }

  function renderHistory(history) {
    const list = byId("profile-history");
    list.replaceChildren();
    byId("history-clear").disabled = history.length === 0;
    if (!history.length) {
      element("p", data.emptyHistory, list);
      return;
    }

    for (let index = history.length - 1; index >= 0; index -= 1) {
      const entry = history[index];
      const previous = history[index - 1];
      const group = element("details", undefined, list);
      group.className = "history-entry";
      group.open = index === history.length - 1;
      const summary = element("summary", dateFormat.format(new Date(entry.date)), group);
      if (isPosition(entry.position)) summary.textContent += " · " + HK.data.config.positions[entry.position];
      const items = element("ul", undefined, group);
      entry.values.forEach((value, skill) => {
        let detail = String(value);
        if (previous) {
          const before = previous.values[skill];
          const change = value - before;
          detail = before + " → " + value + (change > 0 ? " ↑" : change < 0 ? " ↓" : " (без изменений)");
        }
        element("li", data.skills[skill][0] + ": " + detail, items);
      });
    }
  }

  HK.profile = {
    getGaps,
    drawRadar,
    useQuizPosition(position) {
      if (!isPosition(position)) return;
      if (applyQuizPosition) applyQuizPosition(position);
      else pendingQuizPosition = position;
    },
    start() {
      const form = byId("profile-form");
      const fields = form.elements;
      const position = fields.namedItem("position");
      const sliders = buildSliders();
      const values = () => sliders.map(({ input }) => Number(input.value));
      const saved = HK.storage.get("profile");
      let history = readHistory(saved);
      let hasChosenPosition = false;

      Object.keys(data.benchmarks).forEach(key => { element("option", HK.data.quiz.roles[key][0], position).value = key; });
      if (saved && typeof saved === "object") {
        fields.namedItem("name").value = typeof saved.name === "string" ? saved.name : "";
        fields.namedItem("age").value = Number.isInteger(saved.age) ? saved.age : "";
        if (isPosition(saved.position)) {
          position.value = saved.position;
          hasChosenPosition = true;
        }
        if (Array.isArray(saved.values)) sliders.forEach(({ input }, index) => {
          if (Number.isInteger(saved.values[index])) input.value = saved.values[index];
        });
      }

      let displayed;
      let reference;
      const canvas = byId("profile-radar");
      function draw() {
        if (displayed) drawRadar(displayed, reference);
      }

      function update(opening = false) {
        const current = values();
        const benchmark = data.benchmarks[position.value];
        const rows = byId("profile-values");
        rows.replaceChildren();
        sliders.forEach(({ output }, index) => {
          output.value = current[index];
          const row = element("tr", undefined, rows);
          element("th", data.skills[index][0], row).scope = "row";
          element("td", current[index], row);
          element("td", benchmark ? benchmark[index] : "—", row);
        });
        const from = opening || !displayed ? current.map(() => 0) : displayed;
        const previousReference = opening || !reference ? current.map(() => 0) : reference;
        HK.motion.tween(canvas, opening ? "long" : "normal", t => {
          displayed = current.map((value, i) => from[i] + (value - from[i]) * t);
          reference = benchmark?.map((value, i) => previousReference[i] + (value - previousReference[i]) * t);
          draw();
        });
        renderAdvice(current, benchmark);
      }

      applyQuizPosition = value => {
        position.value = value;
        hasChosenPosition = true;
      };
      if (pendingQuizPosition) {
        applyQuizPosition(pendingQuizPosition);
        pendingQuizPosition = undefined;
      }
      position.addEventListener("change", () => { hasChosenPosition = Boolean(position.value); });
      form.addEventListener("input", event => {
        byId("profile-status").textContent = "";
        if (event.target === position || event.target.type === "range") update();
      });
      form.addEventListener("submit", event => {
        event.preventDefault();
        const snapshot = { date: new Date().toISOString(), position: position.value, values: values() };
        history = [...history, snapshot].slice(-historyLimit);
        HK.storage.set("profile", {
          name: fields.namedItem("name").value.trim(),
          age: Number(fields.namedItem("age").value),
          position: snapshot.position,
          values: snapshot.values,
          history
        });
        renderHistory(history);
        byId("history-status").textContent = "";
        byId("profile-status").textContent = data.saved;
        HK.family.renderWeek();
      });
      byId("history-clear").addEventListener("click", () => {
        if (!history.length || !window.confirm(data.clearConfirm)) return;
        history = [];
        const current = HK.storage.get("profile");
        HK.storage.set("profile", { ...current, history });
        renderHistory(history);
        byId("history-status").textContent = data.cleared;
        byId("history-status").focus();
      });
      window.addEventListener("resize", draw);
      window.addEventListener("hk:themechange", draw);
      if (typeof ResizeObserver === "function") {
        new ResizeObserver(draw).observe(byId("profile-radar").parentElement);
      }
      renderHistory(history);

      return () => {
        if (!hasChosenPosition) {
          const result = HK.storage.get("quizResult");
          if (result && isPosition(result.position)) position.value = result.position;
        }
        update(true);
        HK.family.renderWeek();
        HK.family.renderProfileFit();
      };
    }
  };
}());
