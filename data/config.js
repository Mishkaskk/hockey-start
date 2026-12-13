(function () {
  "use strict";

  const HK = window.HK = window.HK || {};
  HK.data = HK.data || {};
  HK.data.config = {
    siteVersion: "1.1.0",
    updatedAt: "13.12.2026",
    siteName: "Хоккейный старт",
    year: 2026,
    author: "",
    city: "",
    checkedDate: "10 декабря 2026 г.",
    storageUnavailable: "Сохранение недоступно в этом режиме браузера",
    priceNote: "Цены ориентировочные, зависят от города и магазина, уточняйте",
    unset: "Не указано",
    unchecked: "Дата пока не указана",
    positions: {
      forward: "нападающий",
      defender: "защитник",
      goalie: "вратарь"
    },
    progressPosition: "Позиция игрока",
    progressSteps: "Шаги пути новичка",
    beginnerStepCount: 7,
    seasonMonths: 10,
    // Ориентир автора, не научная норма.
    budgetThresholds: [5, 15],
    lastPricesCheck: "2026-12-10",
    priceSources: ["Forma Hockey"],
    // Ориентир автора, проверить по объявлениям.
    usedPriceFactors: [0.4, 0.6]
  };
}());
