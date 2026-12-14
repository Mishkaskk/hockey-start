(function () {
  "use strict";
  const HK = window.HK;
  const { element, storage } = HK;
  const data = HK.data.family;
  const byId = id => document.getElementById(id);
  const fitIds = ["helmet", "chest", "elbows", "shorts", "shins", "gloves", "skates", "stick"];
  const trainingDays = [0, 2, 4];

  function button(parent, text, action) {
    const node = element("button", text, parent);
    node.type = "button";
    node.className = "secondary";
    node.addEventListener("click", action);
    return node;
  }

  function progress(parent, total) {
    const bar = element("progress", undefined, parent);
    bar.max = total;
    bar.value = 0;
    bar.setAttribute("aria-hidden", "true");
    const status = element("p", undefined, parent);
    status.setAttribute("role", "status");
    return (count, animate = false) => {
      status.textContent = data.progress + " " + count + " " + data.of + " " + total;
      if (animate) HK.motion.progress(bar, count);
      else bar.value = count;
    };
  }

  function checkbox(parent, text, checked, onChange) {
    const label = element("label", undefined, parent);
    label.className = "choice";
    const input = element("input", undefined, label);
    input.type = "checkbox";
    input.checked = checked;
    element("span", text, label);
    input.addEventListener("change", () => onChange(input.checked));
    return input;
  }

  function buildChecklists() {
    const root = byId("family-checklists");
    element("h2", data.heading, root);
    data.lists.forEach(([title, entries], index) => {
      const key = "familyChecklist" + index;
      const saved = storage.get(key);
      const values = entries.map((_, i) => saved?.[i] === true);
      const detail = element("details", undefined, root);
      detail.className = "panel";
      element("summary", title, detail);
      const body = element("div", undefined, detail);
      body.className = "detail-body";
      const update = progress(body, entries.length);
      const controls = entries.map((text, i) => checkbox(body, text, values[i], checked => {
        values[i] = checked;
        storage.set(key, values);
        update(values.filter(Boolean).length, true);
      }));
      button(body, data.reset, () => {
        values.fill(false);
        controls.forEach(input => { input.checked = false; });
        storage.set(key, values);
        update(0, true);
      });
      update(values.filter(Boolean).length);
    });
  }

  function field(form, title, type) {
    const label = element("label", title, form);
    const input = element(type === "textarea" ? "textarea" : "input", undefined, label);
    if (type !== "textarea") input.type = type;
    return input;
  }

  function formIn(id, title, submitText, hint) {
    const root = byId(id);
    element("h2", title, root);
    element("p", hint, root);
    const form = element("form", undefined, root);
    form.className = "form-stack family-form";
    const submit = element("button", submitText, form);
    submit.className = "primary";
    submit.type = "submit";
    const status = element("p", undefined, root);
    status.setAttribute("role", "status");
    return { root, form, submit, status };
  }

  function measurements(value) {
    return Boolean(value && typeof value === "object" &&
      Object.entries(data.fitFields).every(([key, [, min, max]]) =>
        (key === "head" || key === "foot") && value[key] == null ||
        Number.isFinite(value[key]) && value[key] >= min && value[key] <= max &&
          (key !== "age" || Number.isInteger(value[key]))));
  }

  function measurementSummary(value) {
    return data.matches + ": " + Object.entries(data.fitFields).filter(([key]) => value[key] != null)
      .map(([key, [label]]) => label.split(" (")[0] + " — " + value[key]).join(" · ");
  }

  function buildFit() {
    const { root, form, submit, status } = formIn("family-fit", data.sizeTitle, data.fitSubmit, data.fitHint);
    const inputs = Object.entries(data.fitFields).map(([key, [title, min, max]]) => {
      const input = field(form, title + " (" + min + "–" + max + ")", "number");
      input.min = min;
      input.max = max;
      input.step = key === "age" ? "1" : "0.1";
      input.required = key === "height" || key === "age";
      return [key, input];
    });
    form.append(submit);
    const result = element("div", undefined, root);
    result.className = "form-stack";
    function show(value) {
      result.replaceChildren();
      element("p", measurementSummary(value), result);
      const gear = HK.gear.kit("player", "new");
      for (const id of fitIds) {
        const item = gear.find(entry => entry.id === id);
          HK.images.render(id, result, true);
        element("h3", item.name, result);
        const measure = id === "helmet" ? "head" : id === "skates" ? "foot" :
          ["chest", "shorts"].includes(id) ? "height" : null;
        if (measure && value[measure] != null) {
          element("p", data.fitFields[measure][0].split(" (")[0] + " — " + value[measure], result);
        }
        const rules = element("ul", undefined, result);
        item.fit.forEach(text => element("li", text, rules));
        element("p", data.fitNote, result);
      }
    }
    const saved = storage.get("fitMeasurements");
    if (measurements(saved)) {
      inputs.forEach(([key, input]) => { input.value = saved[key] ?? ""; });
      show(saved);
    }
    form.noValidate = true;
    form.addEventListener("submit", event => {
      event.preventDefault();
      const value = Object.fromEntries(inputs.map(([key, input]) =>
        [key, input.value === "" ? null : input.valueAsNumber]));
      if (!form.checkValidity() || !measurements(value)) {
        status.textContent = data.invalidSize;
        form.querySelector(":invalid")?.focus();
        return;
      }
      storage.set("fitMeasurements", value);
      status.textContent = data.saved;
      show(value);
    });
  }

  function icsText(value) {
    return value.replace(/\\/g, "\\\\").replace(/\r\n|\r|\n/g, "\\n")
      .replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, "");
  }

  function fold(line) {
    const encoder = new TextEncoder();
    let result = "";
    let bytes = 0;
    for (const char of line) {
      const length = encoder.encode(char).length;
      if (bytes + length > 75) {
        result += "\r\n ";
        bytes = 1;
      }
      result += char;
      bytes += length;
    }
    return result;
  }

  function calendarText(title, date, time, note, created, id) {
    const stamp = created.toISOString().replace(/[-:]|\.\d{3}/g, "");
    const start = date.replace(/-/g, "") + "T" + time.replace(":", "") + "00";
    const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Hockey Start//Recruitment reminder//RU",
      "BEGIN:VEVENT", "UID:" + id + "@hockey-start.local", "DTSTAMP:" + stamp, "DTSTART:" + start,
      "SUMMARY:" + icsText(title.trim()), "DESCRIPTION:" + icsText(note),
      "BEGIN:VALARM", "TRIGGER:-P1D", "ACTION:DISPLAY", "DESCRIPTION:" + icsText(title.trim()),
      "END:VALARM", "END:VEVENT", "END:VCALENDAR"];
    return lines.map(fold).join("\r\n") + "\r\n";
  }

  function buildCalendar() {
    const { form, submit, status } = formIn("family-calendar", data.calendarTitle, data.calendarSubmit, data.calendarHint);
    const [title, date, time, note] = data.calendarFields.map((label, index) =>
      field(form, label, ["text", "date", "time", "textarea"][index]));
    title.maxLength = 100;
    note.maxLength = 600;
    [title, date, time].forEach(input => { input.required = true; });
    form.append(submit);
    form.noValidate = true;
    form.addEventListener("submit", event => {
      event.preventDefault();
      const dateParts = /^\d{4}-\d{2}-\d{2}$/.test(date.value);
      const parsed = new Date(date.value + "T00:00:00Z");
      const validDay = dateParts && Number.isFinite(parsed.getTime()) &&
        parsed.toISOString().slice(0, 10) === date.value;
      if (!title.value.trim() || !form.checkValidity() || !validDay || !/^\d{2}:\d{2}$/.test(time.value)) {
        status.textContent = data.calendarError;
        (form.querySelector(":invalid") || (!title.value.trim() ? title : date)).focus();
        return;
      }
      const created = new Date();
      const id = globalThis.crypto?.randomUUID?.() || created.getTime() + "-" + Math.random().toString(36).slice(2);
      const content = calendarText(title.value, date.value, time.value, note.value, created, id);
      const url = URL.createObjectURL(new Blob([content], { type: "text/calendar;charset=utf-8" }));
      const anchor = element("a", undefined, document.body);
      anchor.href = url;
      anchor.download = "hockey-start-" + date.value + ".ics";
      anchor.click();
      anchor.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      status.textContent = data.calendarDone;
    });
  }

  function validWeek(value) {
    return Boolean(value && Array.isArray(value.skills) && value.skills.length === 3 &&
      new Set(value.skills).size === 3 && value.skills.every(index => Number.isInteger(index) && HK.data.profile.skills[index]) &&
      Array.isArray(value.done) && value.done.length === 9 && value.done.every(flag => typeof flag === "boolean"));
  }

  function renderWeek() {
    const root = byId("family-week");
    root.replaceChildren();
    element("h2", data.weekTitle, root);
    element("p", data.weekNote, root);
    const profile = storage.get("profile");
    const benchmark = profile && HK.data.profile.benchmarks[profile.position];
    if (!Array.isArray(profile?.values) || !Array.isArray(benchmark)) {
      element("p", data.weekEmpty, root);
      return;
    }

    function newWeek() {
      const gaps = HK.profile.getGaps(profile.values, benchmark).map(({ index }) => index);
      const order = profile.values.map((_, index) => index).sort((a, b) => profile.values[a] - profile.values[b]);
      return { skills: [...new Set([...gaps, ...order])].slice(0, 3), done: Array(9).fill(false) };
    }
    let week = storage.get("practiceWeek");
    if (!validWeek(week)) {
      week = newWeek();
      storage.set("practiceWeek", week);
    }
    const update = progress(root, 9);
    data.weekDays.forEach((name, day) => {
      const dayIndex = trainingDays.indexOf(day);
      if (dayIndex < 0) {
        element("p", name + " · " + data.rest, root);
        return;
      }
      const block = element("fieldset", undefined, root);
      element("legend", name, block);
      element("p", data.load[dayIndex], block);
      week.skills.forEach((index, skill) => {
        const task = dayIndex * 3 + skill;
        const [title, , exercises] = HK.data.profile.skills[index];
        checkbox(block, title + " · " + exercises[(dayIndex + skill) % 3], week.done[task], checked => {
          week.done[task] = checked;
          storage.set("practiceWeek", week);
          update(week.done.filter(Boolean).length, true);
        });
      });
    });
    const restart = button(root, data.weekReset, () => {
      storage.set("practiceWeek", newWeek());
      renderWeek();
      byId("family-week-reset").focus();
      byId("family-week-status").textContent = data.weekRestarted;
    });
    restart.id = "family-week-reset";
    const status = element("p", undefined, root);
    status.id = "family-week-status";
    status.setAttribute("role", "status");
    update(week.done.filter(Boolean).length);
  }

  function summary(parent) {
    data.lists.forEach(([title, entries], index) => {
      const saved = storage.get("familyChecklist" + index);
      const marked = entries.filter((_, i) => saved?.[i] === true);
      element("p", title + " · " + data.progress + " " + marked.length + " " + data.of + " " + entries.length, parent);
      if (marked.length) {
        const list = element("ul", undefined, parent);
        marked.forEach(text => element("li", text, list));
      }
    });
    const fit = storage.get("fitMeasurements");
    if (measurements(fit)) element("p", measurementSummary(fit), parent);
    const week = storage.get("practiceWeek");
    if (validWeek(week)) {
      element("p", data.weekTitle + " · " + data.progress + " " + week.done.filter(Boolean).length + " " + data.of + " 9", parent);
      const days = element("ul", undefined, parent);
      trainingDays.forEach((day, index) => {
        const done = week.done.slice(index * 3, index * 3 + 3).filter(Boolean).length;
        element("li", data.weekDays[day] + " · " + done + " / 3", days);
      });
    }
    else element("p", data.weekEmpty, parent);
  }

  HK.family = {
    calendarText, measurements, validWeek, renderWeek, summary, buildChecklists, buildFit, buildCalendar,
    renderProfileFit() {
      const saved = storage.get("fitMeasurements");
      const node = byId("family-profile-fit");
      node.textContent = measurements(saved) ? measurementSummary(saved) : "";
      node.hidden = !node.textContent;
    },
    start() {
      byId("family-home-link").textContent = data.heading;
    }
  };
}());
