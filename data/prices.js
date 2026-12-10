(function () {
  "use strict";
  const HK = window.HK = window.HK || {};
  HK.data = HK.data || {};

  // АВТОР: проверить по магазинам и секциям своего города
  // Ориентиры для бюджета в рублях. null означает, что вариант не закладываем в смету.
  HK.data.prices = {
    skates: { new: [3500, 18000], used: [1200, 9000] },
    helmet: { new: [5500, 22000], used: null },
    chest: { new: [2500, 10000], used: [1000, 5000] },
    elbows: { new: [1500, 6500], used: [500, 3000] },
    shorts: { new: [3000, 12000], used: [1000, 5500] },
    shins: { new: [2000, 8500], used: [800, 4500] },
    socksShell: { new: [500, 2300], used: [100, 1000] },
    gloves: { new: [2300, 10000], used: [800, 4800] },
    cup: { new: [800, 3500], used: null },
    mouthguard: { new: [300, 2400], used: null },
    supporter: { new: [700, 3000], used: null },
    neck: { new: [900, 4200], used: null },
    stick: { new: [1000, 14000], used: [500, 6500] },
    uniform: { new: [1400, 6500], used: [600, 3000] },
    jersey: { new: [700, 3200], used: [250, 1500] },
    socks: { new: [300, 1500], used: null },
    bag: { new: [1600, 11000], used: [600, 5000] },
    bottle: { new: [250, 1500], used: null },
    clothes: { new: [600, 3500], used: null },
    goalieMask: { new: [12000, 49000], used: null },
    catcher: { new: [8000, 28000], used: [3500, 15000] },
    blocker: { new: [7000, 25000], used: [3000, 13000] },
    goaliePads: { new: [23000, 75000], used: [9500, 42000] },
    goalieChest: { new: [9500, 34000], used: [4500, 18000] },
    goalieShorts: { new: [6500, 23000], used: [2500, 11000] },
    goalieSkates: { new: [9500, 34000], used: [4500, 18000] },
    goalieStick: { new: [3800, 18000], used: [1800, 9500] },
    goalieKnees: { new: [3200, 11000], used: [1300, 4900] },
    goalieCup: { new: [2400, 9400], used: null },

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
