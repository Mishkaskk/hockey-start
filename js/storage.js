(function () {
  "use strict";

  const HK = window.HK = window.HK || {};
  const memory = Object.create(null);
  const prefix = "hk_";
  const isolated = document.documentElement.hasAttribute("data-hk-test");
  let storageUnavailable = false;

  function useMemory() {
    if (storageUnavailable) return;
    storageUnavailable = true;
    showNotice();
  }

  function showNotice() {
    const notice = document.getElementById("storage-notice");
    if (storageUnavailable && notice && HK.data?.config) {
      notice.textContent = HK.data.config.storageUnavailable;
    }
  }

  const migrations = [
    () => HK.basics.readSteps(),
    () => {
      HK.storage.remove("quizResult");
      const planner = HK.storage.get("sectionPlanner");
      if (planner && typeof planner === "object" && !Array.isArray(planner)) {
        delete planner.generalRatings;
        (Array.isArray(planner.sections) ? planner.sections : []).forEach(section => {
          if (section && typeof section === "object" && !Array.isArray(section)) delete section.ratings;
        });
        HK.storage.set("sectionPlanner", planner);
      }
    }
  ];

  HK.storage = {
    version: migrations.length,
    migrate() {
      const current = this.get("schema_version", 0);
      if (Number.isInteger(current) && current > this.version) return;
      for (let index = Number.isInteger(current) && current > 0 ? current : 0; index < migrations.length; index += 1) {
        migrations[index]();
        this.set("schema_version", index + 1);
      }
    },
    snapshot() {
      const keys = new Set(Object.keys(memory));
      if (!isolated && !storageUnavailable) {
        try {
          const store = window.localStorage;
          for (let index = 0; index < store.length; index += 1) keys.add(store.key(index));
        } catch { useMemory(); }
      }
      const result = {};
      const missing = Symbol();
      for (const key of keys) {
        if (!key?.startsWith(prefix)) continue;
        if (key === prefix + "quizResult") continue;
        const value = this.get(key.slice(prefix.length), missing);
        if (value === missing) continue;
        if (key === prefix + "sectionPlanner" && value && typeof value === "object" && !Array.isArray(value)) {
          const planner = { ...value };
          delete planner.generalRatings;
          if (Array.isArray(planner.sections)) planner.sections = planner.sections.map(section => {
            if (!section || typeof section !== "object" || Array.isArray(section)) return section;
            const clean = { ...section };
            delete clean.ratings;
            return clean;
          });
          result[key] = planner;
        } else result[key] = value;
      }
      return result;
    },
    replace(values) {
      if (isolated) {
        Object.keys(memory).forEach(key => { if (key.startsWith(prefix)) delete memory[key]; });
        Object.entries(values).forEach(([key, value]) => { memory[key] = JSON.stringify(value); });
        return true;
      }
      if (storageUnavailable) return false;
      try {
        const store = window.localStorage;
        const previous = Object.fromEntries(Array.from({ length: store.length }, (_, index) => store.key(index))
          .filter(key => key?.startsWith(prefix)).map(key => [key, store.getItem(key)]));
        try {
          for (const key of Object.keys(previous)) store.removeItem(key);
          for (const [key, value] of Object.entries(values)) store.setItem(key, JSON.stringify(value));
        } catch (error) {
          for (const key of Object.keys(values)) store.removeItem(key);
          for (const [key, value] of Object.entries(previous)) store.setItem(key, value);
          throw error;
        }
        return true;
      } catch { useMemory(); return false; }
    },
    showNotice,
    get(key, fallback = null) {
      const storageKey = prefix + key;
      if (!isolated && !storageUnavailable) {
        try {
          const value = window.localStorage.getItem(storageKey);
          if (value === null) delete memory[storageKey];
          else memory[storageKey] = value;
        } catch {
          useMemory();
        }
      }
      try {
        return storageKey in memory ? JSON.parse(memory[storageKey]) : fallback;
      } catch {
        // Повреждённая запись не мешает загрузке страницы.
        return fallback;
      }
    },
    set(key, value) {
      const storageKey = prefix + key;
      let encoded;
      try {
        encoded = JSON.stringify(value);
      } catch {
        return false;
      }
      if (encoded === undefined) return false;

      // В памяти остаются и записи, сделанные до сбоя браузерного хранилища.
      memory[storageKey] = encoded;
      if (!isolated && !storageUnavailable) {
        try {
          window.localStorage.setItem(storageKey, encoded);
        } catch {
          useMemory();
        }
      }
      return true;
    },
    remove(key) {
      delete memory[prefix + key];
      if (!isolated && !storageUnavailable) {
        try { window.localStorage.removeItem(prefix + key); }
        catch { useMemory(); }
      }
    }
  };
}());
