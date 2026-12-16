(function () {
  "use strict";

  const HK = globalThis.HK = globalThis.HK || {};
  HK.data = HK.data || {};
  HK.data.config = {
    siteVersion: "2.5.0",
    updatedAt: "16.12.2026",
    siteName: "Хоккейный старт",
    year: 2026,
    author: "Савельев Михаил",
    city: "Москва",
    checkedDate: "15 декабря 2026 г.",
    updateAvailable: "Доступна новая версия.",
    updateAction: "Обновить",
    splashSkip: "Пропустить",
    splashScoreLabel: "ХОККЕЙНЫЙ СТАРТ",
    transitionLabel: "Анимации переходов",
    transitionOn: "вкл",
    transitionOff: "выкл",
    animationsLabel: "Анимации",
    scrollTop: "Наверх",
    animations: { enabled: true, intensity: "rich" },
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
    // Учебные пороги интерфейса, не научная или финансовая норма.
    budgetThresholds: [5, 15],
    lastPricesCheck: "2026-12-15",
    priceSources: ["Forma Hockey", "CCM/reeform"],
    // Сценарный коэффициент калькулятора, не статистика объявлений.
    usedPriceFactors: [0.4, 0.6]
  };
}());
