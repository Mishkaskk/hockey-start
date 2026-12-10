(function () {
  "use strict";

  const HK = window.HK = window.HK || {};
  const memory = Object.create(null);
  const prefix = "hk_";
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

  HK.storage = {
    showNotice,
    get(key, fallback = null) {
      const storageKey = prefix + key;
      if (!storageUnavailable) {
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
      if (!storageUnavailable) {
        try {
          window.localStorage.setItem(storageKey, encoded);
        } catch {
          useMemory();
        }
      }
      return true;
    }
  };
}());
