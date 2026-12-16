(function () {
  "use strict";
  const HK = window.HK;
  const labels = HK.data.tests;
  const { element, storage } = HK;
  const cases = [];

  function test(name, run) { cases.push({ name, run }); }

  function equal(actual, expected) {
    if (JSON.stringify(actual) !== JSON.stringify(expected)) {
      throw new Error(labels.different + " " + JSON.stringify(expected) + ", " + labels.actual + " " + JSON.stringify(actual));
    }
  }

  test(labels.pricesVerified, () => {
    const required = ["skates", "helmet", "chest", "elbows", "shorts", "shins", "socksShell", "gloves", "cup", "neck", "stick"];
    required.forEach(id => {
      const entry = HK.data.prices[id];
      equal(Boolean(entry.byAge && entry.byAge.child && entry.byAge.teen), true);
      equal(entry.checkedAt, "2026-12-15");
      equal(entry.sources.length >= (id === "neck" ? 1 : 2) && entry.sourceUrls.length >= 1, true);
      equal(entry.byAge.child.min <= entry.byAge.child.max && entry.byAge.teen.min <= entry.byAge.teen.max, true);
      equal(entry.min, Math.min(entry.byAge.child.min, entry.byAge.teen.min));
      equal(entry.max, Math.max(entry.byAge.child.max, entry.byAge.teen.max));
    });
    ["uniform"].forEach(id => {
      equal(HK.data.prices[id].note.includes("отдельный источник не указан"), true);
      equal(HK.data.prices[id].sources.length, 0);
    });
  });
  test(labels.priceIntegrity, () => {
    Object.entries(HK.data.prices).forEach(([id, entry]) => {
      if (typeof entry.min !== "number" || typeof entry.max !== "number") return;
      equal(entry.min >= 0 && entry.min <= entry.max, true);
      equal(Boolean(entry.note), true);
      if (entry.byAge) {
        equal(entry.byAge.child.min <= entry.byAge.child.max && entry.byAge.teen.min <= entry.byAge.teen.max, true);
        equal(entry.min, Math.min(entry.byAge.child.min, entry.byAge.teen.min));
        equal(entry.max, Math.max(entry.byAge.child.max, entry.byAge.teen.max));
        equal(Boolean(entry.checkedAt && entry.sources.length && entry.sourceUrls.length), true);
      } else if (entry.checkedAt === null) {
        equal(entry.note.includes("Учебный расчётный ориентир"), true);
        equal(entry.sources.length, 0);
        equal(entry.sourceUrls.length, 0);
      }
    });
    equal(HK.data.cost.examples.every(([, description]) => description.includes("Учебный сценарий")), true);
  });
  test(labels.profilePositions, () => {
    equal(Object.keys(HK.data.profile.positions).sort(), Object.keys(HK.data.profile.benchmarks).sort());
    Object.values(HK.data.profile.positions).forEach(([name, description]) => {
      equal(Boolean(name && description), true);
    });
  });

  const ranges = {
    player: { minimum: [47489, 252529], new: [52339, 280429], used: [22226, 173016], mixed: [47545, 249937] },
    goalie: { minimum: [122360, 321699], new: [126510, 346599], used: [60114, 234879], mixed: [97716, 316203] }
  };
  const mixed = { skates: { condition: "used" }, goaliePads: { condition: "used" } };
  test(labels.gearImages, () => {
    const records = HK.data.images.entries;
    equal(records.length, HK.data.gear.items.length);
    records.forEach(record => {
      equal(Boolean(record.path && record.alt && record.author && record.license), true);
      equal(record.path.startsWith("images/gear/"), true);
      if (record.fallback) equal(record.source, "");
      else {
        equal(record.source.startsWith("https://commons.wikimedia.org/wiki/File:"), true);
        equal(["CC0", "Public Domain", "CC BY", "CC BY-SA", "CC BY-SA 4.0"].some(name =>
          record.license === name || record.license.startsWith(name + " ")), true);
        equal(Boolean(record.filename && record.checkedAt), true);
      }
    });
  });
  test(labels.icons, () => {
    const names = ["puck", "stick", "helmet", "skates", "gloves", "whistle", "trophy", "scoreboard", "calendar", "checklist"];
    names.forEach(name => {
      const icon = HK.icon(name);
      equal(icon.namespaceURI, "http:" + "//www.w3.org/2000/svg");
      equal(icon.querySelector("use").getAttribute("href"), "#icon-" + name);
    });
    equal(HK.icon("unknown"), null);
  });
  test(labels.transitions, () => {
    equal(HK.motion.transitionType("profile", "gear"), "puck");
    equal(HK.motion.transitionType("gear", "profile"), "puck");
    equal(HK.motion.transitionType("profile", "cost"), "scoreboard");
    equal(HK.motion.transitionType("cost", "about"), "ice");
  });
  for (const [role, modes] of Object.entries(ranges)) {
    for (const [mode, range] of Object.entries(modes)) {
      test(labels.gear + " · " + HK.data.cost[role] + " · " + HK.data.gear.modes[mode], () => {
        equal(HK.gear.calculateBudget(role, mode, mixed).remaining, range);
      });
    }
  }

  test(labels.purchase, () => {
    const budget = HK.gear.calculateBudget("player", "minimum", { skates: { bought: true, paid: 1250.5 }, helmet: { bought: true } });
    equal(budget.paid, 1250.5);
    equal(budget.estimated, [8300, 26932]);
    equal(budget.remaining, [31199, 149367]);
  });
  test(labels.cost, () => {
    const result = HK.cost.calculate({
      age: 8, fee: 1000, travel: 250, practices: 2, trips: 2, tripCost: 3000, ice: 50, extras: 500, income: 50000
    });
    equal(result.season, [28500, 49000]);
    equal(result.month, [2850, 4900]);
    equal(result.threeYears, [148601.5, 612969]);
    equal(result.share, [5.7, 9.8]);
    equal(HK.cost.calculate({ income: 0 }).share, null);
  });

  test(labels.migration, () => {
    storage.replace({});
    storage.set("beginnerSteps", [true, false, false, true, true, true]);
    storage.set("theme", "dark");
    storage.migrate();
    storage.migrate();
    equal(storage.get("schema_version"), 2);
    equal(storage.get("beginnerSteps"), [true, false, false, true, false, true, true]);
    equal(storage.get("theme"), "dark");
  });
  const stamp = "2026-12-13T10:00:00.000Z";
  test(labels.backup, () => {
    storage.replace({});
    storage.migrate();
    storage.set("theme", "dark");
    const text = HK.plan.backupText(stamp);
    equal(JSON.parse(text).exportedAt, stamp);
    const values = HK.plan.parse(text);
    equal(values, { hk_schema_version: 2, hk_theme: "dark" });
    storage.replace({});
    equal(storage.replace(values), true);
    equal(storage.get("theme"), "dark");
  });
  test(labels.legacyBackup, () => {
    const text = JSON.stringify({ exportedAt: stamp, data: {
      hk_schema_version: 1,
      hk_quizResult: { position: "forward" },
      hk_sectionPlanner: { active: 1, generalRatings: { age: "yes" }, sections: [
        { id: 1, name: "Секция", type: "public", price: 0, notes: "заметка", ratings: { age: "yes" } }
      ] }
    } });
    const values = HK.plan.parse(text);
    equal(values.hk_schema_version, storage.version);
    equal(Object.hasOwn(values, "hk_quizResult"), false);
    equal(Object.hasOwn(values.hk_sectionPlanner, "generalRatings"), false);
    equal(Object.hasOwn(values.hk_sectionPlanner.sections[0], "ratings"), false);
    equal(values.hk_sectionPlanner.sections[0].notes, "заметка");
  });
  test(labels.invalid, () => {
    const file = (version, values) => JSON.stringify({ exportedAt: stamp, data: { hk_schema_version: version, ...values } });
    for (const text of ["{", file(99, {}), file(1, { foreign: true }), file(1, { hk_theme: "pink" }),
      file(1, { hk_gearBudget: [] }), '{"exportedAt":"' + stamp + '","data":{"hk_schema_version":1,"hk_bad":{"__proto__":{}}}}']) {
      let rejected = false;
      try { HK.plan.parse(text); } catch { rejected = true; }
      if (!rejected) throw new Error(labels.rejected);
    }
  });

  test(labels.calendar, () => {
    const raw = HK.family.calendarText("Просмотр, лёд; A", "2027-01-21", "18:30",
      "Первая\nстрока, две; " + "Я".repeat(90), new Date(stamp), "sample");
    const lines = raw.replace(/\r\n /g, "").split("\r\n");
    for (const line of ["BEGIN:VCALENDAR", "VERSION:2.0", "BEGIN:VEVENT", "UID:sample@hockey-start.local",
      "DTSTAMP:20261213T100000Z", "DTSTART:20270121T183000", "SUMMARY:Просмотр\\, лёд\\; A",
      "BEGIN:VALARM", "TRIGGER:-P1D", "ACTION:DISPLAY", "END:VALARM", "END:VEVENT", "END:VCALENDAR"]) {
      equal(lines.includes(line), true);
    }
    equal(lines.some(line => line.startsWith("DESCRIPTION:Первая\\nстрока\\, две\\;")), true);
    equal(raw.split("\r\n").every(line => new TextEncoder().encode(line).length <= 75), true);
  });
  test(labels.size, () => {
    equal(HK.family.measurements({ height: 90, age: 5, foot: 12, head: 40 }), true);
    equal(HK.family.measurements({ height: 210, age: 16, foot: 35, head: 70 }), true);
    equal(HK.family.measurements({ height: 135, age: 9 }), true);
    for (const value of [{ age: 9 }, { height: 135, age: 8.5 }, { height: 211, age: 9 }, { height: 135, age: 9, foot: 11 }]) {
      equal(HK.family.measurements(value), false);
    }
  });

  for (const [question, id] of labels.chat) {
    test(question, async () => {
      const record = HK.data.kb.records.find(entry => entry.id === id);
      equal((await HK.chat.getAnswer(question)).text, record.answer);
    });
  }
  test(labels.moscowSections, () => {
    const data = HK.data.choose;
    const records = data.directory.filter(record => record.showInDirectory !== false);
    const sourceIds = new Set(data.sources.map(source => source.id));
    equal(records.length >= 20, true);
    equal(new Set(records.map(record => record.id)).size, records.length);
    records.forEach(record => {
      equal(Boolean(record.name && record.address && record.age && record.sessionPriceText && record.checkDate), true);
      equal(record.city, "Москва");
      equal(record.sourceIds.length > 0 && record.sourceIds.every(id => sourceIds.has(id)), true);
      equal(Array.isArray(record.details), true);
      if (record.coordinates) {
        equal(record.coordinates.length, 2);
        equal(record.coordinates.every(Number.isFinite), true);
        equal(record.coordinates[0] > 55.3 && record.coordinates[0] < 56, true);
        equal(record.coordinates[1] > 37.2 && record.coordinates[1] < 38, true);
        equal(record.sourceIds.includes("osm-geocoding"), true);
      }
    });
    equal(records.some(record => record.id === "spartak" && record.coordinates), true);
    equal(records.some(record => record.id === "moskvichka" && !record.coordinates), true);
    ["south-ice", "nekrasovka", "meridian", "platinum", "iceday", "mossport-schools"].forEach(id => {
      equal(data.directory.find(record => record.id === id).showInDirectory, false);
    });
  });
  test(labels.moscowOutline, () => {
    const outline = HK.data.moscowOutline;
    const source = HK.data.choose.sources.find(entry => entry.id === "osm-city-outline");
    equal(Array.isArray(outline) && outline.length > 20, true);
    equal(outline.every(point => Array.isArray(point) && point.length === 2 && point.every(Number.isFinite)), true);
    equal(Boolean(source && source.url.includes("openstreetmap.org/relation/102269")), true);
  });
  test(labels.mapTiles, () => {
    const map = HK.data.choose.map;
    const source = HK.data.choose.sources.find(entry => entry.id === "osm-map-tiles");
    equal(typeof HK.map.start === "function" && typeof HK.map.focus === "function", true);
    equal(map.tileUrl, "https://tile.openstreetmap.org/{z}/{x}/{y}.png");
    equal(Boolean(source && source.url === map.attributionUrl), true);
    equal(map.attribution.includes("OpenStreetMap") && map.attribution.includes("ODbL"), true);
    equal(Boolean(map.offlineFile && map.offlineNetwork && map.fallbackTitle), true);
  });
  test(labels.moscowPrices, () => {
    const records = HK.data.choose.directory.filter(record => record.showInDirectory !== false);
    const priced = records.filter(record => /\d[\d\s]*₽/.test(record.sessionPriceText));
    equal(priced.length >= 4, true);
    equal(records.filter(record => record.sessionPriceText.includes("не указана")).length >= 10, true);
    equal(records.every(record => record.sessionPriceText !== "0 ₽ за занятия; экипировка отдельно."), true);
  });
  for (const [question, id] of labels.moscowChat) {
    test(question, async () => {
      const record = HK.data.kb.records.find(entry => entry.id === id);
      if (!record) throw new Error("Не найден ответ " + id);
      equal((await HK.chat.getAnswer(question)).text, record.answer);
    });
  }
  test(labels.moscowFallback, async () => {
    equal((await HK.chat.getAnswer("Какое расписание бесплатных секций Москвы? Нужны документы?" )).text,
      labels.moscowFallbackText);
  });
  test(labels.moscowExternalLink, () => {
    const link = HK.sourceLink("Источник", "https://mos.ru");
    equal(link.target, "_blank");
    equal(link.rel, "noopener noreferrer");
  });
  test(labels.empty, async () => equal((await HK.chat.getAnswer("   ")).text, HK.data.kb.empty));
  test(labels.html, async () => {
    const text = "<img src=x onerror=alert(1)>";
    const reply = await HK.chat.getAnswer(text);
    equal(reply.uncertain, true);
    const node = element("p", text);
    equal(node.textContent, text);
    equal(node.childElementCount, 0);
  });

  test(labels.trivia, () => {
    const unique = new Set();
    for (let i = 0; i < 16; i += 1) {
      const round = HK.comfort.quizRound();
      equal(round.length, 10);
      equal(new Set(round.map(([question]) => question)).size, 10);
      equal(round.every(([, options]) => new Set(options).size === 4), true);
      round.forEach(([question]) => unique.add(question));
    }
    equal(unique.size >= 30, true);
  });

  async function run() {
    document.title = labels.title;
    document.getElementById("tests-title").textContent = labels.title;
    document.getElementById("tests-intro").textContent = labels.intro;
    const summary = document.getElementById("tests-summary");
    const list = document.getElementById("tests-results");
    summary.textContent = labels.running;
    let passed = 0;
    for (const { name, run: check } of cases) {
      try {
        await check();
        element("li", labels.pass + " · " + name, list).className = "test-pass";
        passed += 1;
      } catch (error) {
        element("li", labels.fail + " · " + name + " · " + error.message, list).className = "test-fail";
      } finally {
        storage.replace({});
      }
    }
    summary.textContent = labels.done + " " + passed + " " + labels.of + " " + cases.length;
    summary.dataset.result = passed === cases.length ? "pass" : "fail";
  }

  run();
}());
