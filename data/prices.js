(function () {
  "use strict";
  const HK = window.HK = window.HK || {};
  HK.data = HK.data || {};

  // АВТОР: проверить по магазинам и секциям своего города
  // Подтверждённые цены собраны в Forma Hockey на дату 2026-12-10; ориентировочные, зависят от региона и акций.
  const unchecked = "НЕ ПРОВЕРЕНО";
  const legacy = (min, max, allowUsed) => ({ min, typical: null, max, currency: "RUB", sources: [], checkedAt: null, note: unchecked, allowUsed });
  const verified = (min, typical, max, note) => ({ min, typical, max, currency: "RUB", sources: ["Forma Hockey"], checkedAt: "2026-12-10", note, allowUsed: true });
  HK.data.prices = {
    skates: legacy(3500, 18000, true),
    helmet: legacy(5500, 22000, false),
    chest: legacy(2500, 10000, true),
    elbows: legacy(1500, 6500, true),
    shorts: legacy(3000, 12000, true),
    shins: legacy(2000, 8500, true),
    socksShell: legacy(500, 2300, true),
    gloves: legacy(2300, 10000, true),
    cup: legacy(800, 3500, false),
    mouthguard: legacy(300, 2400, false),
    supporter: legacy(700, 3000, false),
    neck: legacy(900, 4200, false),
    stick: legacy(1000, 14000, true),
    uniform: legacy(1400, 6500, true),
    jersey: legacy(700, 3200, true),
    socks: legacy(300, 1500, false),
    bag: legacy(1600, 11000, true),
    bottle: legacy(250, 1500, false),
    clothes: legacy(600, 3500, false),
    goalieMask: legacy(12000, 49000, false),
    catcher: verified(17990, 24490, 26490, "Четыре предложения YTH/JR, медиана выборки."),
    blocker: legacy(7000, 25000, true),
    goaliePads: verified(47990, 57990, 75990, "Пять предложений YTH/JR, медиана выборки."),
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
