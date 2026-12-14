(function () {
  "use strict";
  const HK = window.HK;
  const data = HK.data.choose;
  const { element, formatRubles } = HK;
  const byId = id => document.getElementById(id);
  const ratingText = Object.fromEntries(data.ratings);
  const ratingValues = { yes: 1, partial: .5, no: 0 };
  const maxSections = 3;
  const sourceById = Object.fromEntries(data.sources.map(source => [source.id, source]));
  const recordById = Object.fromEntries(data.directory.map(record => [record.id, record]));
  const missing = "Уточняйте в секции";

  function sourceSummary(record) {
    return record ? record.sourceIds.map(id => sourceById[id]?.label).filter(Boolean).join("; ") || missing : missing;
  }

  function checkSummary(record) {
    return record ? record.checkMethod + "; проверка тренером: " + record.coachCheck : missing;
  }

  function score(ratings) {
    const checked = data.criteria.map(([key]) => ratingValues[ratings[key]])
      .filter(value => typeof value === "number");
    const percent = checked.length ? Math.round(100 * checked.reduce((sum, value) => sum + value, 0) / checked.length) : 0;
    return { percent, checked: checked.length };
  }

  function scoreText({ percent, checked }) {
    return checked ? percent + "% · " + checked + " / " + data.criteria.length : data.noScore;
  }

  function readSections(value) {
    if (!Array.isArray(value)) return [];
    return value.filter(section => section && Number.isSafeInteger(section.id) && section.id > 0 &&
      typeof section.name === "string" && Object.prototype.hasOwnProperty.call(data.types, section.type))
      .slice(0, maxSections);
  }

  function buildComparison(sections) {
    byId("choose-comparison").hidden = !sections.length;
    const thead = byId("choose-table-head");
    const tbody = byId("choose-table-body");
    thead.replaceChildren();
    tbody.replaceChildren();
    if (!sections.length) return;

    const header = element("tr", undefined, thead);
    element("th", "Критерий", header).scope = "col";
    sections.forEach(section => { element("th", section.name, header).scope = "col"; });
    const rows = [
      ["Тип", section => recordById[section.catalogId]?.category || data.types[section.type]],
      ["Возраст", section => recordById[section.catalogId]?.age || missing],
      ["Адрес", section => recordById[section.catalogId]?.address || missing],
      ["Стоимость занятий", section => recordById[section.catalogId]?.sessionPriceText ||
        (Number.isFinite(section.price) ? formatRubles(section.price) + " в месяц" : missing)],
      ["Дата проверки", section => recordById[section.catalogId]?.checkDate || missing],
      ["Источник", section => sourceSummary(recordById[section.catalogId])],
      ["Способ проверки", section => checkSummary(recordById[section.catalogId])],
      ["Оценка и проверенные пункты", section => scoreText(score(section.ratings || {}))],
      ...data.criteria.map(([key, title]) => [title, section => ratingText[section.ratings?.[key]] || ratingText[""]]),
      ["Заметки", section => section.notes || missing]
    ];
    rows.forEach(([title, cellValue]) => {
      const row = element("tr", undefined, tbody);
      element("th", title, row).scope = "row";
      sections.forEach(section => {
        const cell = element("td", cellValue(section), row);
        if (title === "Оценка и проверенные пункты") {
          const result = score(section.ratings || {});
          const best = Math.max(...sections.map(candidate => {
            const candidateScore = score(candidate.ratings || {});
            return candidateScore.checked ? candidateScore.percent : -1;
          }));
          if (result.checked && result.percent === best) {
            cell.classList.add("best-value");
            element("strong", data.bestScore, cell);
          }
        }
      });
    });
  }

  function buildDirectory(addToComparison) {
    const city = byId("directory-city");
    const type = byId("directory-type");
    const list = byId("directory-list");
    const cities = new Set(data.directory.map(record => record.city));
    cities.forEach(cityName => { element("option", cityName, city).value = cityName; });
    [...new Set(data.directory.map(record => record.category))].forEach(category => {
      element("option", category, type).value = category;
    });
    function render() {
      list.replaceChildren();
      const matches = data.directory.filter(record =>
        (!city.value || city.value === record.city) && (!type.value || type.value === record.category)
      );
      byId("directory-count").textContent = matches.length
        ? "Найдено: " + matches.length
        : "В подборке нет секций с такими фильтрами.";
      matches.forEach(record => {
        const card = element("article", undefined, list);
        card.className = "directory-card form-stack";
        element("p", record.city + " · " + record.category, card).className = "directory-meta";
        element("h3", record.name, card);
        const facts = element("dl", undefined, card);
        const rows = [
          ["Возраст", record.age || missing], ["Адрес", record.address || missing],
          ["Стоимость занятий", record.sessionPriceText || missing],
          ...(record.institutions ? [["Учреждения", record.institutions.join("; ")]] : []),
          ...record.details
        ];
        rows.forEach(([label, value]) => {
          element("dt", label, facts);
          element("dd", value || missing, facts);
        });
        element("p", "Дата проверки: " + record.checkDate, card);
        element("p", "Способ проверки: " + record.checkMethod + ". Проверка тренером: " + record.coachCheck + ".", card);
        element("p", "Источник:", card);
        record.sourceIds.forEach(id => {
          const source = sourceById[id];
          if (!source) return;
          HK.sourceLink(source.label, source.url, card);
          element("small", data.externalNote, card);
          if (source.note) element("small", source.note, card);
        });
        const add = element("button", "Добавить в сравнение", card);
        add.type = "button";
        add.className = "secondary";
        add.setAttribute("aria-label", "Добавить в сравнение — " + record.name);
        add.addEventListener("click", () => addToComparison(record));
      });
    }
    city.addEventListener("change", render);
    type.addEventListener("change", render);
    render();
  }
  HK.choose = {
    score,
    start() {
      const saved = HK.storage.get("sectionPlanner") || {};
      let sections = readSections(saved.sections);
      const generalRatings = saved.generalRatings && typeof saved.generalRatings === "object" ? saved.generalRatings : {};
      const form = byId("choose-form");
      const name = form.elements.namedItem("sectionName");
      const type = form.elements.namedItem("sectionType");
      const price = form.elements.namedItem("monthlyPrice");
      const notes = form.elements.namedItem("notes");
      const target = byId("choose-target");
      const status = byId("choose-status");
      const checklist = byId("choose-checklist");
      let active = sections.some(section => section.id === saved.active) ? saved.active : 0;
      let editing = null;
      const pending = byId("choose-pending");

      function save() {
        HK.storage.set("sectionPlanner", { sections, generalRatings, active });
      }

      function renderRatings() {
        const current = sections.find(section => section.id === active);
        const ratings = current ? current.ratings || {} : generalRatings;
        for (const select of checklist.querySelectorAll("select")) {
          select.value = ratings[select.name] || "";
          if (select.selectedIndex < 0) select.value = "";
        }
        const remaining = [...checklist.querySelectorAll("select")].filter(select => {
          select.parentElement.hidden = pending.checked && Boolean(select.value);
          return !select.value;
        });
        byId("choose-complete").hidden = !pending.checked || remaining.length > 0;
        const result = score(ratings);
        byId("choose-progress").value = result.percent;
        byId("choose-score").textContent = scoreText(result);
        buildComparison(sections);
      }

      function renderSections() {
        const list = byId("choose-list");
        list.replaceChildren();
        target.replaceChildren();
        element("option", data.general, target).value = "0";
        byId("choose-empty").hidden = Boolean(sections.length);
        byId("choose-limit").hidden = sections.length < maxSections || Boolean(editing);
        form.hidden = sections.length >= maxSections && !editing;
        byId("choose-cancel").hidden = !editing;
        byId("choose-form-title").textContent = editing ? data.edit : "Добавить секцию";
        byId("choose-save").textContent = editing ? "Сохранить изменения" : "Добавить секцию";

        sections.forEach(section => {
          element("option", section.name, target).value = section.id;
          const item = element("div", undefined, list);
          item.className = "section-item";
          const catalogRecord = recordById[section.catalogId];
          element("h3", section.name, item);
          element("p", (catalogRecord?.category || data.types[section.type]) +
            (catalogRecord?.sessionPriceText ? " · " + catalogRecord.sessionPriceText :
              Number.isFinite(section.price) ? " · " + formatRubles(section.price) + " в месяц" : ""), item);
          const actions = element("div", undefined, item);
          actions.className = "actions";
          const edit = element("button", "Изменить", actions);
          edit.className = "secondary";
          edit.type = "button";
          edit.setAttribute("aria-label", data.edit + " — " + section.name);
          edit.addEventListener("click", () => {
            editing = section.id;
            name.value = section.name;
            name.setCustomValidity("");
            type.value = section.type;
            price.value = Number.isFinite(section.price) ? section.price : "";
            notes.value = section.notes || "";
            status.textContent = "";
            renderSections();
            name.focus();
          });
          const remove = element("button", "Удалить", actions);
          remove.className = "secondary";
          remove.type = "button";
          remove.setAttribute("aria-label", data.remove + " — " + section.name);
          remove.addEventListener("click", () => {
            if (!window.confirm(data.removeConfirm)) return;
            sections = sections.filter(item => item.id !== section.id);
            if (editing === section.id) {
              editing = null;
              form.reset();
            }
            if (active === section.id) active = 0;
            save();
            renderSections();
            status.textContent = "Секция удалена.";
            target.focus();
          });
        });
        target.value = active;
        renderRatings();
      }

      Object.entries(data.types).forEach(([key, label]) => { element("option", label, type).value = key; });
      byId("choose-empty").textContent = data.empty;
      byId("choose-limit").textContent = data.limit;
      data.questions.forEach(question => element("li", question, byId("choose-questions")));
      data.flags.forEach(flag => element("li", flag, byId("choose-flags")));

      data.criteria.forEach(([key, title, description]) => {
        const item = element("div", undefined, checklist);
        item.className = "criterion";
        const label = element("label", title, item);
        const note = element("p", description, item);
        note.id = "criteria-" + key + "-description";
        const select = element("select", undefined, item);
        select.name = key;
        select.id = "criteria-" + key;
        select.setAttribute("aria-describedby", note.id);
        label.htmlFor = select.id;
        data.ratings.forEach(([value, text]) => { element("option", text, select).value = value; });
      });

      target.addEventListener("change", () => {
        active = Number(target.value);
        save();
        renderRatings();
      });
      pending.addEventListener("change", renderRatings);
      checklist.addEventListener("change", ({ target: select }) => {
        const current = sections.find(section => section.id === active);
        if (current) current.ratings = { ...current.ratings, [select.name]: select.value };
        else generalRatings[select.name] = select.value;
        save();
        renderRatings();
        if (select.parentElement.hidden) {
          const next = checklist.querySelector(".criterion:not([hidden]) select");
          (next || pending).focus();
        }
      });
      function addSection(fields) {
        if (sections.length >= maxSections) return false;
        active = Math.max(0, ...sections.map(section => section.id)) + 1;
        sections.push({ id: active, ...fields, ratings: {} });
        return true;
      }

      buildDirectory(record => {
        const existing = sections.find(item => item.catalogId === record.id);
        if (existing) {
          active = existing.id;
          status.textContent = "Эта секция уже есть в сравнении.";
        } else if (addSection({ catalogId: record.id, name: record.name, type: record.type, price: null, notes: "" })) {
          status.textContent = "Секция добавлена из каталога.";
        } else {
          status.textContent = data.limit;
          status.focus();
          return;
        }
        save();
        renderSections();
        target.focus();
      });
      name.addEventListener("input", () => name.setCustomValidity(""));
      form.addEventListener("submit", event => {
        event.preventDefault();
        if (!name.value.trim()) {
          name.setCustomValidity("Введите название секции.");
          name.reportValidity();
          return;
        }
        const fields = {
          name: name.value.trim(), type: type.value,
          price: price.value === "" ? null : Number(price.value), notes: notes.value.trim()
        };
        if (editing) {
          const section = sections.find(item => item.id === editing);
          Object.assign(section, fields);
          active = editing;
          status.textContent = "Изменения сохранены.";
        } else {
          if (!addSection(fields)) return;
          status.textContent = "Секция добавлена.";
        }
        editing = null;
        form.reset();
        save();
        renderSections();
        target.focus();
      });
      byId("choose-cancel").addEventListener("click", () => {
        editing = null;
        name.setCustomValidity("");
        form.reset();
        renderSections();
        if (form.hidden) target.focus();
        else name.focus();
      });
      renderSections();
    }
  };
}());
