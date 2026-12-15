(function () {
  "use strict";
  const HK = window.HK;
  const data = HK.data.images;
  const ui = data.ui;
  const svgNS = "http:" + "//www.w3.org/2000/svg";
  const byId = Object.fromEntries(data.entries.map(item => [item.id, item]));
  let returnFocus = null;
  const shapes = {
    helmet: ["M30 82V62a50 42 0 0 1 100 0v20h-10v18H40V82z", "M39 78h82", "M47 81v17", "M64 81v17", "M81 81v17", "M98 81v17", "M115 81v17"],
    chest: ["M50 28l-22 12-10 34 22 9 10-25v44h60V58l10 25 22-9-10-34-22-12-15 12H65z", "M80 40v62", "M50 67h60"],
    elbows: ["M38 43q22-16 42 4v37q-20 20-42 4z", "M82 51q20-20 42-4v45q-22 16-42-4z", "M42 61h35", "M85 61h35"],
    shorts: ["M38 34h84l-6 34-10 45-28-3-7-39-7 39-28 3-10-45z", "M40 43h80", "M78 70h10"],
    shins: ["M38 25h34l-4 30 5 54H37l5-44z", "M88 25h34l-4 40 5 44H89l5-54z", "M40 56h30", "M90 56h30"],
    gloves: ["M42 92q-14-10-12-28l8-33q3-10 10-7l3 22 7-35q2-9 9-7l2 31 7-31q3-9 10-5l-1 35 9-25q4-8 10-3l-5 37 10-12q8-5 11 4l-10 37q-8 25-35 25z"],
    cup: ["M49 28h62l-8 65q-2 15-23 23-21-8-23-23z", "M49 41h62", "M62 50h36"],
    mouthguard: ["M34 52q46-34 92 0l-10 35q-36 22-72 0z", "M48 56l5 22", "M64 52l3 29", "M80 50v32", "M96 52l-3 29", "M112 56l-5 22"],
    neck: ["M58 25v33q0 23 22 23t22-23V25", "M49 56q0 38 31 38t31-38", "M50 62h60"],
    stick: ["M43 22l56 79", "M96 94l22 17q8 6 14-1l6-8", "M43 22l-5-7"],
    jersey: ["M48 25l-26 16 16 30 15-9v49h54V62l15 9 16-30-26-16-18 17H66z", "M80 43v49", "M52 73h56"],
    socks: ["M48 22h28v57l-14 29-20-10 10-24z", "M88 22h28v52l10 24-20 10-14-29z"],
    bag: ["M32 51h96l-5 56H37z", "M53 51q0-25 27-25t27 25", "M32 69h96", "M68 79h24"],
    bottle: ["M65 19h30v18l10 9v60H55V46l10-9z", "M65 51h30", "M70 68h20"],
    clothes: ["M47 31l-22 13 14 25 15-8v39h52V61l15 8 14-25-22-13-18 14H65z", "M62 80h36"],
    mask: ["M40 29q40-20 80 0l-5 54q-35 32-70 0z", "M52 53h56", "M54 62l52 14", "M106 62L54 76", "M64 55v25", "M96 55v25"],
    catcher: ["M48 96q-22-15-16-38l13-38q4-10 12-5l-3 24 11-31q4-9 12-4l-8 35 16-28q6-8 12-2L90 47l17-19q8-5 12 2L97 73q21-8 28 1 6 7-5 13l-39 24q-20 9-33-15z"],
    blocker: ["M52 22h56v69H52z", "M64 91v21h32V91", "M60 39h40", "M60 54h40", "M60 69h40"],
    goaliePads: ["M26 23h48l-4 53 4 38H27l6-44z", "M86 23h48l-7 47 6 44H85l4-38z", "M31 53h40", "M91 53h40"],
    skates: ["M41 24h48v43l37 18q10 6 7 15l-4 9H34q-10-8-3-18l10-12z", "M38 101h94", "M50 43h28", "M52 52l25 9"],
    goalieSkates: ["M36 28h52v40l39 18q12 7 8 16l-4 8H30q-9-8-2-18l12-13z", "M35 102h98", "M51 47h29", "M52 57l27 9"],
    goalieStick: ["M39 20l39 82", "M75 98l37 14q10 4 14-5l4-10", "M39 20l-5-7"]
  };

  function makeSvg(item, large = false) {
    const svg = document.createElementNS(svgNS, "svg");
    svg.setAttribute("viewBox", "0 0 160 128");
    svg.setAttribute("role", "img");
    svg.setAttribute("aria-label", item.alt);
    svg.setAttribute("focusable", "false");
    svg.classList.add("gear-illustration");
    if (large) svg.classList.add("gear-illustration-large");
    const backdrop = document.createElementNS(svgNS, "rect");
    backdrop.setAttribute("x", "4"); backdrop.setAttribute("y", "4");
    backdrop.setAttribute("width", "152"); backdrop.setAttribute("height", "120");
    backdrop.setAttribute("rx", "18"); backdrop.setAttribute("class", "gear-illustration-bg");
    svg.append(backdrop);
    const paths = shapes[item.icon] || shapes.helmet;
    paths.forEach((value, index) => {
      const path = document.createElementNS(svgNS, "path");
      path.setAttribute("d", value);
      path.setAttribute("class", index ? "gear-illustration-detail" : "gear-illustration-shape");
      svg.append(path);
    });
    return svg;
  }

  function attribution(item, parent) {
    if (item.fallback) {
      HK.element("span", ui.iconCaption, parent);
      return;
    }
    const caption = ui.photoCaption + item.author + ", " + item.license;
    const link = HK.sourceLink(caption, item.source, parent);
    link.setAttribute("aria-label", caption + ui.sourceSuffix);
  }

  function photo(item, eager = false) {
    const img = HK.element("img");
    img.src = item.path;
    img.alt = item.alt;
    img.width = 320;
    img.height = 220;
    img.loading = eager ? "eager" : "lazy";
    img.decoding = "async";
    img.addEventListener("error", () => {
      const fallback = makeSvg(item);
      fallback.classList.add("gear-image-fallback");
      img.replaceWith(fallback);
    }, { once: true });
    return img;
  }

  function openLarge(item, trigger) {
    const dialog = document.getElementById("gear-image-dialog");
    const content = document.getElementById("gear-image-dialog-content");
    const caption = document.getElementById("gear-image-dialog-caption");
    content.replaceChildren();
    caption.replaceChildren();
    returnFocus = trigger;
    if (item.fallback) content.append(makeSvg(item, true));
    else content.append(photo(item, true));
    attribution(item, caption);
    if (!dialog.open) dialog.showModal();
    dialog.dataset.returnFocus = trigger.id || "";
  }

  function render(id, parent, compact = false) {
    const item = byId[id];
    if (!item) return null;
    const figure = HK.element("figure", undefined, parent);
    figure.className = compact ? "gear-image gear-image-compact" : "gear-image";
    const button = HK.element("button", undefined, figure);
    button.type = "button";
    button.className = "gear-image-open";
    button.setAttribute("aria-label", ui.openImage + item.alt);
    button.append(item.fallback ? makeSvg(item) : photo(item));
    button.addEventListener("click", () => openLarge(item, button));
    const caption = HK.element("figcaption", undefined, figure);
    attribution(item, caption);
    return figure;
  }

  function renderSources(parent) {
    parent.replaceChildren();
    HK.element("li", ui.svgSummary, parent);
    const item = data.entries.find(entry => !entry.fallback);
    if (item) {
      const row = HK.element("li", undefined, parent);
      HK.element("strong", item.alt + ". ", row);
      attribution(item, row);
    }
  }

  function start() {
    const dialog = document.getElementById("gear-image-dialog");
    document.getElementById("about-image-title").textContent = ui.aboutTitle;
    document.getElementById("about-image-note").textContent = ui.aboutNote;
    document.getElementById("gear-image-dialog-title").textContent = ui.dialogTitle;
    const close = document.getElementById("gear-image-dialog-close");
    close.textContent = ui.closeMark;
    close.setAttribute("aria-label", ui.closeDialog);
    close.addEventListener("click", () => dialog.close());
    dialog.addEventListener("close", () => {
      if (returnFocus?.isConnected) returnFocus.focus();
      returnFocus = null;
    });
    dialog.addEventListener("click", event => { if (event.target === dialog) dialog.close(); });
    close.addEventListener("keydown", event => {
      if (event.key === "Escape") dialog.close();
    });
    renderSources(document.getElementById("about-image-list"));
  }

  HK.images = { byId, render, start };
}());
