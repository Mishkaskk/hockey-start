(function () {
  "use strict";
  const HK = window.HK;
  const data = HK.data.gear;
  const prices = HK.data.prices;
  const { element, formatRubles } = HK;
  const byId = id => document.getElementById(id);
  const items = data.items.map(([id, name, role, first, purpose, fit, inspect, used, care]) =>
    ({ id, name, role, first, purpose, fit, inspect, used, care })
  );

  function formatRange([low, high]) {
    return low === high ? formatRubles(low) : formatRubles(low) + " – " + formatRubles(high);
  }

  function agePriceText(entry) {
    if (!entry.byAge) return entry.note;
    return data.agePriceLabels[0] + ": " + formatRange([entry.byAge.child.min, entry.byAge.child.max]) +
      " · " + data.agePriceLabels[1] + ": " + formatRange([entry.byAge.teen.min, entry.byAge.teen.max]);
  }

  function addList(container, entries) {
    entries.forEach(entry => element("li", entry, container));
  }

  function kit(role, mode) {
    return items.filter(item => (item.role === role || item.role === "both") &&
      (mode !== "minimum" || item.first));
  }

  function priceCondition(id, mode, choice) {
    return prices[id].allowUsed && (mode === "used" || (mode === "mixed" && choice === "used")) ? "used" : "new";
  }

  function priceRange(id, condition) {
    const { min, max } = prices[id];
    if (condition !== "used") return [min, max];
    const [low, high] = HK.data.config.usedPriceFactors;
    return [Math.round(min * low), Math.round(max * high)];
  }

  function calculateBudget(role, mode, selections = {}) {
    const remaining = [0, 0];
    const estimated = [0, 0];
    let paidCents = 0;
    let hasEstimated = false;
    for (const { id } of kit(role, mode)) {
      const state = selections[id] || {};
      const range = priceRange(id, priceCondition(id, mode, state.condition));
      if (state.bought && Number.isFinite(state.paid) && state.paid >= 0) {
        paidCents += Math.round(state.paid * 100);
      } else {
        const target = state.bought ? estimated : remaining;
        target[0] += range[0];
        target[1] += range[1];
        hasEstimated ||= Boolean(state.bought);
      }
    }
    return { remaining, estimated, paid: paidCents / 100, hasEstimated };
  }

  HK.gear = {
    calculateBudget,
    kit,
    priceCondition,
    priceRange,
    start() {
      const storageKey = "gearBudget";
      const saved = HK.storage.get(storageKey) || {};
      const selections = saved.items && typeof saved.items === "object" ? saved.items : {};
      const role = byId("gear-role");
      const mode = byId("gear-mode");
      const controls = new Map();
      const schemeSvg = byId("gear-silhouette");
      const schemePanel = byId("gear-dresser-panel");
      const zoneItems = {
        player: { helmet: "helmet", chest: "chest", elbows: "elbows", gloves: "gloves", shorts: "shorts", shins: "shins", skates: "skates", stick: "stick" },
        goalie: { helmet: "goalieMask", chest: "goalieChest", elbows: "goalieKnees", gloves: "catcher", blocker: "blocker", shorts: "goalieShorts", shins: "goaliePads", skates: "goalieSkates", stick: "goalieStick", "goalie-cup": "goalieCup" }
      };
      let selectedZone = "helmet";

      function preference(id) {
        return selections[id] && typeof selections[id] === "object" ? selections[id] : {};
      }

      function save() {
        HK.storage.set(storageKey, { role: role.value, mode: mode.value, items: selections });
      }

      function renderScheme() {
        const mapping = zoneItems[role.value];
        const selectedId = mapping[selectedZone] || mapping.helmet;
        byId("gear-dresser-title").textContent = data.schemeTitle;
        byId("gear-scheme-note").textContent = data.schemeNote;
        byId("gear-silhouette-title").textContent = data.schemeSvgTitle;
        byId("gear-silhouette-description").textContent = data.schemeSvgDescription;
        schemeSvg.querySelectorAll("[data-gear-zone]").forEach(zone => {
          const itemId = mapping[zone.dataset.gearZone];
          const item = items.find(entry => entry.id === itemId);
          zone.hidden = !item;
          zone.setAttribute("aria-label", item ? item.name : "");
          zone.setAttribute("aria-pressed", String(itemId === selectedId));
          zone.classList.toggle("is-selected", Boolean(itemId === selectedId));
        });
        const item = items.find(entry => entry.id === selectedId);
        schemePanel.replaceChildren();
        if (!item) {
          element("p", data.schemePanelEmpty, schemePanel);
          return;
        }
        const title = element("h3", item.name, schemePanel);
        title.prepend(HK.icon("helmet"));
        HK.images.render(item.id, schemePanel, true);
        element("h4", data.schemeUse, schemePanel);
        element("p", item.purpose, schemePanel);
        element("h4", data.schemeFit, schemePanel);
        addList(element("ol", undefined, schemePanel), item.fit);
        element("h4", data.schemePrice, schemePanel);
        const entry = prices[item.id];
        element("p", data.conditions.new + " · " + formatRange(priceRange(item.id, "new")), schemePanel);
        element("p", agePriceText(entry), schemePanel);
        element("p", entry.note + ". " + HK.data.config.priceNote, schemePanel).className = "privacy";
      }

      function renderReceipt() {
        const list = byId("gear-receipt-items");
        list.replaceChildren();
        byId("gear-receipt-title").textContent = data.receiptTitle;
        byId("gear-receipt-mode").textContent = data.receiptMode + ": " + data.modes[mode.value] + " · " + role.options[role.selectedIndex].textContent;
        const set = kit(role.value, mode.value);
        set.forEach(item => {
          const row = element("div", undefined, list);
          const state = preference(item.id);
          const isBought = state.bought === true;
          const range = priceRange(item.id, priceCondition(item.id, mode.value, state.condition));
          const paid = isBought && Number.isFinite(state.paid) && state.paid >= 0
            ? formatRubles(state.paid) : formatRange(range);
          element("dt", item.name, row);
          element("dd", (isBought ? data.receiptBought : data.receiptNeeded) + " · " + data.receiptPrice + " " + paid, row);
        });
        const { remaining, estimated, paid } = calculateBudget(role.value, mode.value, selections);
        byId("gear-receipt-total").textContent = data.receiptTotal + ": " + formatRange([remaining[0] + estimated[0] + paid, remaining[1] + estimated[1] + paid]);
        byId("gear-receipt-note").textContent = data.receiptNote;
      }

      function condition(id) { return priceCondition(id, mode.value, preference(id).condition); }

      function totals() {
        const { remaining, estimated, paid, hasEstimated } = calculateBudget(role.value, mode.value, selections);
        for (const [id, control] of controls) {
          if (control.plan) control.plan.price.textContent = formatRange(priceRange(id, condition(id)));
        }
        byId("gear-total").textContent = formatRange([remaining[0] + estimated[0] + paid, remaining[1] + estimated[1] + paid]);
        byId("gear-remaining").textContent = formatRange(remaining);
        byId("gear-spent").textContent = formatRubles(paid);
        byId("gear-estimate").textContent = formatRange(estimated);
        byId("gear-estimate-box").hidden = !hasEstimated;
        renderReceipt();
      }

      function purchaseControl(item, parent) {
        const label = element("label", undefined, parent);
        label.className = "choice gear-purchased";
        const input = element("input", undefined, label);
        input.type = "checkbox";
        input.checked = preference(item.id).bought === true;
        input.setAttribute("aria-label", data.bought + " — " + item.name);
        element("span", data.bought, label);

        input.addEventListener("change", () => {
          selections[item.id] = { ...preference(item.id), bought: input.checked };
          const { plan, card } = controls.get(item.id);
          card.checked = input.checked;
          if (plan) {
            plan.check.checked = input.checked;
            plan.paidLabel.hidden = !input.checked;
          }
          save();
          totals();
        });
        return input;
      }

      function makeCard(item, parent) {
        const card = element("details", undefined, parent);
        card.className = "panel";
        element("summary", item.name, card);
        const body = element("div", undefined, card);
        body.className = "detail-body";
      HK.images.render(item.id, body);
        element("p", item.purpose, body);
        element("p", item.first ? "Первоочередная позиция для комплекта. Требования уточните у тренера." :
          "Дополнительная позиция. Покупку можно обсудить с тренером.", body);
        element("h3", "Как подобрать размер", body);
        addList(element("ol", undefined, body), item.fit);
        element("h3", "Что проверить при покупке", body);
        element("p", item.inspect, body);
        element("h3", "Можно ли брать б/у", body);
        element("p", item.used || data.usedInspect, body);
        const entry = prices[item.id];
        const priceInfo = element("div", undefined, body);
        priceInfo.className = "gear-price-info";
        element("p", data.conditions.new + " · " + formatRange(priceRange(item.id, "new")), priceInfo);
        element("p", agePriceText(entry), priceInfo);
        if (entry.typical !== null) element("p", data.typicalPrice + " · " + formatRubles(entry.typical), priceInfo);
        element("p", entry.allowUsed ? data.usedEstimate + " · " + formatRange(priceRange(item.id, "used")) : data.noUsed, priceInfo);
        element("p", entry.note, priceInfo).className = "privacy";
        element("p", HK.data.config.priceNote, priceInfo).className = "privacy";
        element("h3", "Уход и замена", body);
        element("p", item.care, body);
        return purchaseControl(item, body);
      }

      function makePlanRow(item, parent) {
        const row = element("tr", undefined, parent);
        element("th", item.name, row).scope = "row";
        const offer = element("td", undefined, row);
        const entry = prices[item.id];
        const state = preference(item.id);
        if (mode.value === "mixed" && entry.allowUsed) {
          const label = element("label", "Состояние", offer);
          label.className = "stack-label";
          const select = element("select", undefined, label);
          select.setAttribute("aria-label", "Состояние — " + item.name);
          Object.entries(data.conditions).forEach(([key, text]) => { element("option", text, select).value = key; });
          select.value = condition(item.id);
          select.addEventListener("change", () => {
            selections[item.id] = { ...preference(item.id), condition: select.value };
            save();
            totals();
          });
        } else {
          element("span", data.conditions[condition(item.id)], offer);
        }
        const price = element("p", "", offer);
        const purchase = element("td", undefined, row);
        const check = purchaseControl(item, purchase);
        const paidLabel = element("label", data.paid, purchase);
        paidLabel.className = "stack-label";
        paidLabel.hidden = !check.checked;
        const paid = element("input", undefined, paidLabel);
        paid.type = "number";
        paid.min = 0;
        paid.max = 10000000;
        paid.step = "0.01";
        paid.inputMode = "decimal";
        paid.setAttribute("aria-label", data.paid + " — " + item.name);
        paid.value = Number.isFinite(state.paid) ? state.paid : "";
        paid.addEventListener("input", () => {
          if (!paid.validity.valid) return;
          selections[item.id] = { ...preference(item.id), paid: paid.value === "" ? null : paid.valueAsNumber };
          save();
          totals();
        });
        return { check, paidLabel, price };
      }

      function render() {
        const plan = byId("gear-plan");
        const cards = byId("gear-cards");
        const first = byId("gear-first");
        const later = byId("gear-later");
        controls.clear();
        plan.replaceChildren();
        cards.replaceChildren();
        first.replaceChildren();
        later.replaceChildren();
        byId("gear-goalie-note").hidden = role.value !== "goalie";
        const compatible = kit(role.value, "new");
        compatible.forEach(item => {
          const card = makeCard(item, cards);
          const row = mode.value !== "minimum" || item.first ? makePlanRow(item, plan) : null;
          controls.set(item.id, { card, plan: row });
          element("li", item.name, item.first ? first : later);
        });
        byId("gear-later-note").textContent = later.children.length ? data.laterNote : data.nothingLater;
        renderScheme();
        totals();
      }

      Object.entries(data.modes).forEach(([key, label]) => { element("option", label, mode).value = key; });
      role.value = saved.role === "goalie" ? "goalie" : "player";
      mode.value = Object.prototype.hasOwnProperty.call(data.modes, saved.mode) ? saved.mode : "minimum";
      byId("gear-goalie-note").textContent = data.goalieNote;
      byId("gear-condition-note").textContent = data.conditionNotice;
      byId("gear-first-note").textContent = data.firstNote;
      byId("gear-paid-note").textContent = data.paidHint;
      addList(byId("gear-shopping"), data.shopping);
      addList(byId("gear-mistakes"), data.mistakes);
      byId("gear-print").textContent = data.printReceipt;
      byId("gear-print").addEventListener("click", () => {
        const receipt = byId("gear-receipt");
        receipt.hidden = false;
        document.body.classList.add("print-budget");
        window.addEventListener("afterprint", () => {
          document.body.classList.remove("print-budget");
          receipt.hidden = true;
        }, { once: true });
        window.print();
      });
      schemeSvg.addEventListener("click", event => {
        const zone = event.target.closest("[data-gear-zone]");
        if (zone && !zone.hidden && zoneItems[role.value][zone.dataset.gearZone]) {
          selectedZone = zone.dataset.gearZone;
          renderScheme();
        }
      });
      schemeSvg.addEventListener("keydown", event => {
        const zone = event.target.closest("[data-gear-zone]");
        if (!zone || zone.hidden || !["Enter", " "].includes(event.key)) return;
        event.preventDefault();
        selectedZone = zone.dataset.gearZone;
        renderScheme();
      });
      [role, mode].forEach(select => select.addEventListener("change", () => {
        save();
        render();
      }));
      render();
    }
  };
}());
