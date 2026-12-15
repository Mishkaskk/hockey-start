(function () {
  "use strict";
  const HK = window.HK = window.HK || {};
  HK.data = HK.data || {};

  // АВТОР: проверить по магазинам и секциям своего города
  // Отметка подтверждения означает диапазон каталожных предложений для обеих возрастных линеек на указанную дату.
  const legacy = (min, max, allowUsed) => ({ min, typical: null, max, currency: "RUB", sources: [], sourceUrls: [], checkedAt: null, byAge: null, note: "Расчётный ориентир проекта; отдельный источник не указан. Уточняйте цену у продавца.", allowUsed });
  const verifiedSingle = (min, typical, max, note) => ({ min, typical, max, currency: "RUB", sources: ["Forma Hockey"], sourceUrls: ["https://forma.hockey/catalog/vratar/"], checkedAt: "2026-12-10", byAge: null, note, allowUsed: true });
  const catalogSources = {
    forma: "https://forma.hockey/catalog/",
    ccmProtection: "https://reeform.ccm.ru/catalog/zashchita/",
    ccmSkates: "https://reeform.ccm.ru/catalog/konki/",
    ccmShins: "https://reeform.ccm.ru/catalog/shchitki/",
    ccmSticks: "https://reeform.ccm.ru/catalog/klyushki/",
    ccmPants: "https://reeform.ccm.ru/catalog/trusy/",
    ccmAccessories: "https://reeform.ccm.ru/catalog/gamashi_dzhersi/"
  };
  const verified = (child, teen, sources, note) => ({
    min: Math.min(child.min, teen.min), typical: null, max: Math.max(child.max, teen.max), currency: "RUB",
    sources: sources.map(source => source.store), sourceUrls: sources.map(source => source.url),
    checkedAt: "2026-12-15", byAge: { child, teen }, note, allowUsed: true
  });
  HK.data.prices = {
    skates: verified({ min: 7990, max: 41890 }, { min: 9550, max: 76230 }, [
      { store: "Forma Hockey", url: catalogSources.forma + "konki/" }, { store: "CCM/reeform", url: catalogSources.ccmSkates }
    ], "Каталожные предложения YTH и JR; цена зависит от модели."),
    helmet: legacy(5500, 22000, false),
    chest: verified({ min: 3650, max: 8990 }, { min: 7100, max: 20324 }, [
      { store: "Forma Hockey", url: catalogSources.forma + "zashchita/nagrudniki/" }, { store: "CCM/reeform", url: catalogSources.ccmProtection }
    ], "Каталожные предложения YTH и JR; наборы защиты исключены."),
    elbows: verified({ min: 3300, max: 4900 }, { min: 4290, max: 14990 }, [
      { store: "Forma Hockey", url: catalogSources.forma + "zashchita/nalokotniki/" }, { store: "CCM/reeform", url: catalogSources.ccmProtection }
    ], "Каталожные предложения YTH и JR."),
    shorts: verified({ min: 6599, max: 9990 }, { min: 13950, max: 21990 }, [
      { store: "Forma Hockey", url: catalogSources.forma + "zashchita/trusy/" }, { store: "CCM/reeform", url: catalogSources.ccmPants }
    ], "Каталожные предложения YTH и JR."),
    shins: verified({ min: 3190, max: 8690 }, { min: 7107, max: 17390 }, [
      { store: "Forma Hockey", url: catalogSources.forma + "zashchita/shchitki/" }, { store: "CCM/reeform", url: catalogSources.ccmShins }
    ], "Каталожные предложения YTH и JR."),
    socksShell: legacy(500, 2300, true),
    gloves: verified({ min: 4990, max: 10990 }, { min: 14550, max: 23374 }, [
      { store: "Forma Hockey", url: catalogSources.forma + "zashchita/perchatki/" }, { store: "CCM/reeform", url: catalogSources.ccmProtection }
    ], "Каталожные предложения YTH и JR."),
    cup: legacy(800, 3500, false),
    mouthguard: legacy(300, 2400, false),
    supporter: legacy(700, 3000, false),
    neck: legacy(900, 4200, false),
    stick: verified({ min: 4500, max: 22490 }, { min: 11800, max: 30490 }, [
      { store: "Forma Hockey", url: catalogSources.forma + "klyushki/" }, { store: "CCM/reeform", url: catalogSources.ccmSticks }
    ], "Каталожные предложения YTH и JR."),
    uniform: legacy(1400, 6500, true),
    jersey: legacy(700, 3200, true),
    socks: legacy(300, 1500, false),
    bag: legacy(1600, 11000, true),
    bottle: legacy(250, 1500, false),
    clothes: legacy(600, 3500, false),
    goalieMask: legacy(12000, 49000, false),
    catcher: verifiedSingle(17990, 24490, 26490, "Четыре предложения YTH/JR, медиана выборки."),
    blocker: legacy(7000, 25000, true),
    goaliePads: verifiedSingle(47990, 57990, 75990, "Пять предложений YTH/JR, медиана выборки."),
    goalieChest: legacy(9500, 34000, true),
    goalieShorts: legacy(6500, 23000, true),
    goalieSkates: legacy(9500, 34000, true),
    goalieStick: legacy(3800, 18000, true),
    goalieKnees: legacy(3200, 11000, true),
    goalieCup: legacy(2400, 9400, false),

    // АВТОР: проверить по магазинам и секциям своего города
    recurring: {
      public: [0, 5000, "месяц"],
      private: [6000, 20000, "месяц"],
      ice: [0, 600, "тренировка"],
      sharpening: [300, 900, "заточка"],
      travel: [0, 5000, "месяц"],
      trips: [2000, 30000, "выезд"],
      camp: [10000, 50000, "лагерь или блок допзанятий"],
      uniform: [1500, 7000, "сезон"],
      medical: [0, 4000, "сезон"],
      supplies: [100, 600, "месяц"]
    },

    // АВТОР: проверить по магазинам и секциям своего города
    replacement: [
      { maxAge: 8, frequency: [0.75, 1, "раз в сезон"] },
      { maxAge: 11, frequency: [0.5, 1, "раз в сезон"] },
      { maxAge: 16, frequency: [0.33, 0.75, "раз в сезон"] }
    ]
  };
}());
