(function () {
  "use strict";
  const HK = window.HK = window.HK || {};
  HK.data = HK.data || {};

  // Расчётные диапазоны без источника не выдаются за проверенные цены.
  const legacy = (min, max, allowUsed) => ({ min, typical: null, max, currency: "RUB", sources: [], sourceUrls: [], checkedAt: null, byAge: null, note: "Учебный расчётный ориентир, не подтверждённая цена магазина; отдельный источник не указан. Уточняйте сумму у продавца или секции.", allowUsed });
  const verifiedSingle = (min, typical, max, note) => ({ min, typical, max, currency: "RUB", sources: ["Forma Hockey"], sourceUrls: ["https://forma.hockey/catalog/vratar/"], checkedAt: "2026-12-10", byAge: null, note, allowUsed: true });
  const catalogSources = {
    forma: "https://forma.hockey/catalog/",
    ccmProtection: "https://reeform.ccm.ru/catalog/zashchita/",
    ccmSkates: "https://reeform.ccm.ru/catalog/konki/",
    ccmShins: "https://reeform.ccm.ru/catalog/shchitki/",
    ccmSticks: "https://reeform.ccm.ru/catalog/klyushki/",
    ccmPants: "https://reeform.ccm.ru/catalog/trusy/",
    ccmAccessories: "https://reeform.ccm.ru/catalog/gamashi_dzhersi/",
    ccmHelmets: "https://reeform.ccm.ru/catalog/shlemy_s_maskoy/",
    ccmJock: "https://reeform.ccm.ru/catalog/zashchita_pakha/"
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
    helmet: verified({ min: 8300, max: 12990 }, { min: 10600, max: 26932 }, [
      { store: "Forma Hockey", url: "https://forma.hockey/catalog/zashchita/shlem_igroka_s_maskoy/" },
      { store: "CCM/reeform", url: catalogSources.ccmHelmets }
    ], "Каталожные предложения шлемов с маской/решёткой YTH и JR; дорогая модель JR на момент проверки отсутствовала в продаже."),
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
    socksShell: verified({ min: 990, max: 1400 }, { min: 690, max: 4129 }, [
      { store: "Forma Hockey", url: "https://forma.hockey/catalog/odezhda/gamashi_i_reytuzy/" },
      { store: "CCM/reeform", url: catalogSources.ccmAccessories }
    ], "Каталожные предложения гамаш YTH и JR; цена зависит от модели и наличия."),
    gloves: verified({ min: 4990, max: 10990 }, { min: 14550, max: 23374 }, [
      { store: "Forma Hockey", url: catalogSources.forma + "zashchita/perchatki/" }, { store: "CCM/reeform", url: catalogSources.ccmProtection }
    ], "Каталожные предложения YTH и JR."),
    cup: verified({ min: 3290, max: 4590 }, { min: 2490, max: 4990 }, [
      { store: "Forma Hockey", url: "https://forma.hockey/catalog/zashchita/zashchita_pakha/" },
      { store: "CCM/reeform", url: catalogSources.ccmJock }
    ], "Каталожные предложения ракушек/защиты паха YTH и JR; отдельно проверьте, нужна ли ракушка, если она уже входит в бандаж."),
    mouthguard: legacy(300, 2400, false),
    supporter: legacy(700, 3000, false),
    neck: verified({ min: 790, max: 2490 }, { min: 990, max: 6990 }, [
      { store: "Forma Hockey", url: "https://forma.hockey/catalog/zashchita/zashchita_shei/" }
    ], "Каталожные предложения защиты шеи YTH и JR; цена зависит от модели и наличия."),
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

    // Расчётные ориентиры бюджета, не цены конкретной секции.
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

    // Возрастные коэффициенты замены — допущения калькулятора, не нормативы.
    replacement: [
      { maxAge: 8, frequency: [0.75, 1, "раз в сезон"] },
      { maxAge: 11, frequency: [0.5, 1, "раз в сезон"] },
      { maxAge: 16, frequency: [0.33, 0.75, "раз в сезон"] }
    ]
  };
}());
