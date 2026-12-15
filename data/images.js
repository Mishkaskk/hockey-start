(function () {
  "use strict";
  const HK = window.HK = window.HK || {};
  HK.data = HK.data || {};

  const entries = [
    ["skates", "images/gear/inline-svg.svg", "Хоккейные коньки", "skates"],
    ["helmet", "images/gear/inline-svg.svg", "Шлем с полной решёткой", "helmet"],
    ["chest", "images/gear/inline-svg.svg", "Хоккейный нагрудник", "chest"],
    ["elbows", "images/gear/inline-svg.svg", "Хоккейные налокотники", "elbows"],
    ["shorts", "images/gear/inline-svg.svg", "Хоккейные шорты", "shorts"],
    ["shins", "images/gear/inline-svg.svg", "Хоккейные щитки", "shins"],
    ["socksShell", "images/gear/inline-svg.svg", "Хоккейные гамаши", "socks"],
    ["gloves", "images/gear/inline-svg.svg", "Хоккейные перчатки", "gloves"],
    ["cup", "images/gear/inline-svg.svg", "Защитная ракушка", "cup"],
    ["mouthguard", "images/gear/inline-svg.svg", "Хоккейная капа", "mouthguard"],
    ["supporter", "images/gear/inline-svg.svg", "Бандаж для ракушки", "shorts"],
    ["neck", "images/gear/inline-svg.svg", "Защита шеи", "neck"],
    ["stick", "images/gear/inline-svg.svg", "Клюшка полевого игрока", "stick"],
    ["uniform", "images/gear/inline-svg.svg", "Игровая форма", "jersey"],
    ["jersey", "images/gear/inline-svg.svg", "Тренировочный свитер", "jersey"],
    ["socks", "images/gear/inline-svg.svg", "Тонкие носки для коньков", "socks"],
    ["bag", "images/gear/inline-svg.svg", "Хоккейная сумка", "bag"],
    ["bottle", "images/gear/inline-svg.svg", "Бутылка для воды", "bottle"],
    ["clothes", "images/gear/inline-svg.svg", "Сменная одежда", "clothes"],
    ["goalieMask", "images/gear/inline-svg.svg", "Вратарская маска", "mask"],
    ["catcher", "images/gear/inline-svg.svg", "Вратарская ловушка", "catcher"],
    ["blocker", "images/gear/inline-svg.svg", "Вратарский блин", "blocker"],
    ["goaliePads", "images/gear/inline-svg.svg", "Вратарские щитки", "goaliePads"],
    ["goalieChest", "images/gear/inline-svg.svg", "Нагрудник вратаря", "chest"],
    ["goalieShorts", "images/gear/inline-svg.svg", "Шорты вратаря", "shorts"],
    ["goalieSkates", "images/gear/inline-svg.svg", "Коньки вратаря", "skates"],
    ["goalieStick", "images/gear/inline-svg.svg", "Клюшка вратаря", "stick"],
    ["goalieKnees", "images/gear/goalie-knees.jpg", "Наколенники вратаря", "elbows"],
    ["goalieCup", "images/gear/inline-svg.svg", "Защита паха вратаря", "cup"]
  ];
  const photoInfo = {
    goalieKnees: {
      ["author"]: "Santeri Viinamäki",
      license: "CC BY-SA 4.0",
      filename: "Ice hockey knee pads.jpg",
      source: "https://commons.wikimedia.org/wiki/File:Ice_hockey_knee_pads.jpg",
      sourceTitle: "File:Ice hockey knee pads.jpg",
      fallback: false
    }
  };

  HK.data.images = {
    checkedAt: "2026-12-14",
    ui: {
      iconCaption: "SVG-иконка проекта",
      openImage: "Открыть крупно: ",
      photoCaption: "Фото: ",
      sourceSuffix: ". Источник Wikimedia Commons",
      notFound: "Подходящее фото не найдено; используется SVG-иконка проекта.",
      svgSummary: "Для большинства предметов используются собственные SVG-иконки проекта",
      aboutTitle: "Изображения и лицензии",
      aboutNote: "Фото на Wikimedia Commons используется там, где удалось подтвердить подходящий предмет и разрешённую лицензию; для остальных позиций показаны SVG-иконки.",
      dialogTitle: "Изображение экипировки",
      closeDialog: "Закрыть изображение",
      closeMark: "×"
    },
    entries: entries.map(([id, path, alt, icon]) => ({
      id, path, alt, icon,
      ["author"]: photoInfo[id]?.author || "Векторная иконка проекта",
      license: photoInfo[id]?.license || "Локальная SVG-иконка",
      filename: photoInfo[id]?.filename || "Встроенная SVG-иконка",
      source: photoInfo[id]?.source || "",
      sourceTitle: photoInfo[id]?.sourceTitle || "",
      checkedAt: "2026-12-14",
      fallback: photoInfo[id]?.fallback ?? true
    }))
  };
}());
