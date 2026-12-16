(function () {
  "use strict";

  const HK = window.HK;
  const data = HK.data.choose.map;
  const byId = id => document.getElementById(id);
  const tileSize = 256;
  const minZoom = 6;
  const maxZoom = 18;
  const svgNS = "http:" + "//www.w3.org/2000/svg";
  const state = { center: [55.751244, 37.618423], zoom: 9, records: [], selectedId: "", firstFit: true, drag: null, requestId: 0 };
  const viewport = byId("section-map");
  const tileLayer = byId("section-map-tiles");
  const offlineLayer = byId("section-map-offline");
  const fallback = byId("section-map-fallback");
  const markerLayer = byId("section-map-markers");
  const popup = byId("section-map-popup");

  function dimensions() {
    return { width: Math.max(viewport.clientWidth, 320), height: Math.max(viewport.clientHeight, 300) };
  }

  function worldPoint(lat, lon, zoom) {
    const scale = tileSize * Math.pow(2, zoom);
    const boundedLat = Math.max(-85.05112878, Math.min(85.05112878, lat));
    const sin = Math.sin(boundedLat * Math.PI / 180);
    return {
      x: (lon + 180) / 360 * scale,
      y: (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * scale
    };
  }

  function geographicPoint(x, y, zoom) {
    const scale = tileSize * Math.pow(2, zoom);
    const lon = x / scale * 360 - 180;
    const n = Math.PI - 2 * Math.PI * y / scale;
    const lat = 180 / Math.PI * Math.atan(Math.sinh(n));
    return [lat, lon];
  }

  function viewPoint(lat, lon, size) {
    const center = worldPoint(state.center[0], state.center[1], state.zoom);
    const point = worldPoint(lat, lon, state.zoom);
    return { x: point.x - center.x + size.width / 2, y: point.y - center.y + size.height / 2 };
  }

  function fitRecords() {
    const pinned = state.records.filter(record => Array.isArray(record.coordinates) && record.coordinates.length === 2);
    if (!pinned.length) return;
    const size = dimensions();
    const lats = pinned.map(record => record.coordinates[0]);
    const lons = pinned.map(record => record.coordinates[1]);
    const minLat = Math.min(...lats), maxLat = Math.max(...lats);
    const minLon = Math.min(...lons), maxLon = Math.max(...lons);
    state.center = [(minLat + maxLat) / 2, (minLon + maxLon) / 2];
    state.zoom = minZoom;
    for (let zoom = minZoom; zoom <= 12; zoom += 1) {
      const a = worldPoint(maxLat, minLon, zoom);
      const b = worldPoint(minLat, maxLon, zoom);
      if (b.x - a.x <= size.width * .78 && b.y - a.y <= size.height * .72) state.zoom = zoom;
      else break;
    }
  }

  function setStatus(message) {
    byId("section-map-status").textContent = message;
  }

  function showOffline(message) {
    tileLayer.hidden = true;
    offlineLayer.hidden = false;
    setStatus(state.records.length ? message : message + " " + data.noCoordinates);
    drawFallback();
    renderMarkers();
  }

  function renderTiles() {
    const token = ++state.requestId;
    if (location.protocol === "file:") {
      showOffline(data.offlineFile);
      return;
    }
    if (!(location.protocol === "http:" || location.protocol === "https:") || navigator.onLine === false) {
      showOffline(data.offlineNetwork);
      return;
    }

    const size = dimensions();
    const center = worldPoint(state.center[0], state.center[1], state.zoom);
    const left = center.x - size.width / 2;
    const top = center.y - size.height / 2;
    const x0 = Math.floor(left / tileSize), x1 = Math.floor((left + size.width - 1) / tileSize);
    const y0 = Math.max(0, Math.floor(top / tileSize));
    const y1 = Math.min(Math.pow(2, state.zoom) - 1, Math.floor((top + size.height - 1) / tileSize));
    const tileCount = Math.max(0, (x1 - x0 + 1) * (y1 - y0 + 1));
    let loaded = 0;
    let failed = false;
    tileLayer.replaceChildren();
    tileLayer.hidden = false;
    offlineLayer.hidden = false;
    setStatus(data.tileLoading);
    if (!tileCount) { showOffline(data.offlineNetwork); return; }
    const ready = () => {
      if (token !== state.requestId || failed || loaded !== tileCount) return;
      offlineLayer.hidden = true;
      setStatus(state.records.length ? data.tileReady : data.tileReady + " " + data.noCoordinates);
      renderMarkers();
    };
    for (let tileX = x0; tileX <= x1; tileX += 1) {
      for (let tileY = y0; tileY <= y1; tileY += 1) {
        const wrappedX = ((tileX % Math.pow(2, state.zoom)) + Math.pow(2, state.zoom)) % Math.pow(2, state.zoom);
        const image = document.createElement("img");
        image.className = "map-tile";
        image.alt = "";
        image.decoding = "async";
        image.draggable = false;
        image.style.left = (tileX * tileSize - left) + "px";
        image.style.top = (tileY * tileSize - top) + "px";
        image.onload = () => { loaded += 1; ready(); };
        image.onerror = () => {
          if (token !== state.requestId || failed) return;
          failed = true;
          showOffline(data.offlineNetwork);
        };
        const url = data.tileUrl.replace("{z}", String(state.zoom)).replace("{x}", String(wrappedX)).replace("{y}", String(tileY));
        tileLayer.appendChild(image);
        image.src = url;
      }
    }
    drawFallback();
    renderMarkers();
  }

  function drawFallback() {
    const size = dimensions();
    fallback.setAttribute("viewBox", "0 0 " + size.width + " " + size.height);
    fallback.replaceChildren();
    const background = document.createElementNS(svgNS, "rect");
    background.setAttribute("width", String(size.width));
    background.setAttribute("height", String(size.height));
    background.setAttribute("class", "map-fallback-ground");
    fallback.appendChild(background);
    const outline = Array.isArray(HK.data.moscowOutline) ? HK.data.moscowOutline : [];
    if (outline.length > 2) {
      const points = outline.map(([lon, lat]) => {
        const point = viewPoint(lat, lon, size);
        return point.x.toFixed(1) + "," + point.y.toFixed(1);
      }).join(" ");
      const polygon = document.createElementNS(svgNS, "polygon");
      polygon.setAttribute("points", points);
      polygon.setAttribute("class", "map-fallback-boundary");
      fallback.appendChild(polygon);
    }
    const label = document.createElementNS(svgNS, "text");
    label.setAttribute("x", "16");
    label.setAttribute("y", "28");
    label.setAttribute("class", "map-fallback-label");
    label.textContent = data.fallbackTitle;
    fallback.appendChild(label);
  }

  function renderMarkers() {
    const size = dimensions();
    const pinned = state.records.filter(record => Array.isArray(record.coordinates) && record.coordinates.length === 2 && record.coordinates.every(Number.isFinite));
    markerLayer.replaceChildren();
    if (!pinned.length) return;
    const groups = [];
    pinned.forEach(record => {
      const point = viewPoint(record.coordinates[0], record.coordinates[1], size);
      let group = groups.find(item => Math.hypot(item.x - point.x, item.y - point.y) < 44);
      if (!group) { group = { x: point.x, y: point.y, records: [] }; groups.push(group); }
      group.records.push(record);
      group.x = group.records.reduce((sum, item) => sum + viewPoint(item.coordinates[0], item.coordinates[1], size).x, 0) / group.records.length;
      group.y = group.records.reduce((sum, item) => sum + viewPoint(item.coordinates[0], item.coordinates[1], size).y, 0) / group.records.length;
    });
    groups.forEach(group => {
      if (group.x < -24 || group.x > size.width + 24 || group.y < -34 || group.y > size.height + 24) return;
      const button = document.createElement("button");
      button.type = "button";
      button.className = group.records.length > 1 ? "map-marker map-cluster" : "map-marker";
      button.dataset.recordIds = group.records.map(record => record.id).join(",");
      button.style.left = group.x + "px";
      button.style.top = group.y + "px";
      if (group.records.length === 1) {
        const record = group.records[0];
        const badge = HK.element("span", "•", button);
        badge.setAttribute("aria-hidden", "true");
        button.setAttribute("aria-label", data.markerPrefix + record.name);
        button.setAttribute("aria-pressed", String(state.selectedId === record.id));
        button.addEventListener("click", () => openRecord(record, button));
      } else {
        const badge = HK.element("span", String(group.records.length), button);
        badge.setAttribute("aria-hidden", "true");
        button.setAttribute("aria-label", data.clusterLabel + group.records.length + ". " + data.clusterAction);
        button.addEventListener("click", () => {
          if (state.zoom < maxZoom) {
            state.center = [group.records.reduce((sum, record) => sum + record.coordinates[0], 0) / group.records.length,
              group.records.reduce((sum, record) => sum + record.coordinates[1], 0) / group.records.length];
            state.zoom = Math.min(maxZoom, state.zoom + 1);
            renderMap();
            viewport.focus({ preventScroll: true });
          } else showGroup(group.records);
        });
      }
      markerLayer.appendChild(button);
    });
  }

  function renderPointList() {
    const list = byId("section-map-points");
    list.replaceChildren();
    state.records.forEach(record => {
      const button = HK.element("button", data.listItem + record.name, list);
      button.type = "button";
      button.className = "map-point-button";
      button.setAttribute("aria-label", data.markerPrefix + record.name);
      button.addEventListener("click", () => focus(record.id));
    });
  }

  function closePopup(returnFocus) {
    popup.hidden = true;
    popup.replaceChildren();
    if (returnFocus) {
      if (state.lastTrigger?.isConnected) state.lastTrigger.focus();
      else viewport.focus({ preventScroll: true });
    }
  }

  function openRecord(record, trigger) {
    state.selectedId = record.id;
    state.lastTrigger = trigger;
    popup.replaceChildren();
    const heading = HK.element("h4", record.name, popup);
    heading.id = "section-map-popup-title";
    HK.element("p", record.category || HK.data.choose.types[record.type], popup);
    HK.element("p", data.popupAddress + record.address, popup);
    HK.element("p", data.popupAge + record.age, popup);
    HK.element("p", data.popupPrice + record.sessionPriceText, popup);
    const actions = HK.element("div", undefined, popup);
    actions.className = "map-popup-actions";
    const cardButton = HK.element("button", data.selectRecord, actions);
    cardButton.type = "button";
    cardButton.className = "secondary";
    cardButton.addEventListener("click", () => focusCard(record));
    const close = HK.element("button", "×", actions);
    close.type = "button";
    close.className = "map-popup-close secondary";
    close.setAttribute("aria-label", data.closePopup);
    close.addEventListener("click", () => closePopup(true));
    popup.hidden = false;
    popup.setAttribute("aria-labelledby", heading.id);
    markerLayer.querySelectorAll(".map-marker[aria-pressed]").forEach(button => {
      button.setAttribute("aria-pressed", String(button === trigger));
    });
  }

  function showGroup(records) {
    state.lastTrigger = document.activeElement;
    popup.replaceChildren();
    const heading = HK.element("h4", data.clusterLabel + records.length, popup);
    heading.id = "section-map-popup-title";
    records.forEach(record => {
      const button = HK.element("button", record.name, popup);
      button.type = "button";
      button.className = "map-popup-record";
      button.dataset.recordId = record.id;
      button.addEventListener("click", () => openRecord(record, button));
    });
    popup.hidden = false;
    popup.setAttribute("aria-labelledby", heading.id);
  }

  function focusCard(record) {
    closePopup(false);
    const card = byId("directory-card-" + record.id);
    if (!card) return;
    card.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "center" });
    card.focus({ preventScroll: true });
  }

  function renderMap() {
    drawFallback();
    renderTiles();
  }

  function zoomBy(amount) {
    state.zoom = Math.max(minZoom, Math.min(maxZoom, state.zoom + amount));
    closePopup(false);
    renderMap();
  }

  function panContent(dx, dy) {
    const center = worldPoint(state.center[0], state.center[1], state.zoom);
    state.center = geographicPoint(center.x - dx, center.y - dy, state.zoom);
    closePopup(false);
    renderMap();
  }

  function handleKey(event) {
    if (event.key === "Escape" && !popup.hidden) { event.preventDefault(); closePopup(true); return; }
    if (event.target !== viewport) return;
    if (event.key === "+" || event.key === "=") { event.preventDefault(); zoomBy(1); }
    else if (event.key === "-") { event.preventDefault(); zoomBy(-1); }
    else if (event.key === "ArrowLeft") { event.preventDefault(); panContent(80, 0); }
    else if (event.key === "ArrowRight") { event.preventDefault(); panContent(-80, 0); }
    else if (event.key === "ArrowUp") { event.preventDefault(); panContent(0, 80); }
    else if (event.key === "ArrowDown") { event.preventDefault(); panContent(0, -80); }
  }

  function start() {
    if (state.started) return;
    state.started = true;
    byId("section-map-zoom-in").setAttribute("aria-label", data.zoomIn);
    byId("section-map-zoom-out").setAttribute("aria-label", data.zoomOut);
    document.querySelector("[data-map-controls]").setAttribute("aria-label", data.mapControls);
    document.querySelector("[data-section-map-key]").textContent = data.key;
    byId("section-map-zoom-in").addEventListener("click", () => zoomBy(1));
    byId("section-map-zoom-out").addEventListener("click", () => zoomBy(-1));
    viewport.addEventListener("keydown", handleKey);
    viewport.addEventListener("wheel", event => {
      if (event.target.closest(".map-popup")) return;
      event.preventDefault();
      if (event.deltaY) zoomBy(event.deltaY < 0 ? 1 : -1);
    }, { passive: false });
    viewport.addEventListener("pointerdown", event => {
      if (event.target.closest("button, a, .map-popup, .map-controls, .map-attribution")) return;
      state.drag = { id: event.pointerId, x: event.clientX, y: event.clientY, dx: 0, dy: 0 };
      viewport.classList.add("is-dragging");
      viewport.setPointerCapture(event.pointerId);
    });
    viewport.addEventListener("pointermove", event => {
      if (!state.drag || state.drag.id !== event.pointerId) return;
      state.drag.dx = event.clientX - state.drag.x;
      state.drag.dy = event.clientY - state.drag.y;
      byId("section-map-content").style.transform = "translate(" + state.drag.dx + "px," + state.drag.dy + "px)";
    });
    const finishDrag = event => {
      if (!state.drag || state.drag.id !== event.pointerId) return;
      const { dx, dy } = state.drag;
      state.drag = null;
      viewport.classList.remove("is-dragging");
      byId("section-map-content").style.transform = "";
      if (dx || dy) panContent(dx, dy);
    };
    viewport.addEventListener("pointerup", finishDrag);
    viewport.addEventListener("pointercancel", finishDrag);
    byId("section-map-attribution").href = data.attributionUrl;
    byId("section-map-attribution").textContent = data.attribution;
    window.addEventListener("resize", () => { if (!offlineLayer.hidden || tileLayer.childElementCount) renderMap(); });
    window.addEventListener("offline", () => { state.requestId += 1; showOffline(data.offlineNetwork); });
    window.addEventListener("online", renderMap);
  }

  function setRecords(records) {
    state.records = records.filter(record => Array.isArray(record.coordinates) && record.coordinates.length === 2 && record.coordinates.every(Number.isFinite));
    if (state.firstFit && state.records.length) { fitRecords(); state.firstFit = false; }
    if (state.selectedId && !state.records.some(record => record.id === state.selectedId)) {
      state.selectedId = "";
      closePopup(false);
    }
    renderPointList();
    drawFallback();
    renderMarkers();
    renderTiles();
  }

  function focus(id) {
    const record = state.records.find(item => item.id === id);
    if (!record) return;
    if (state.zoom < 11) state.zoom = 11;
    state.center = record.coordinates.slice();
    renderMap();
    viewport.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "center" });
    window.requestAnimationFrame(() => {
      const marker = Array.from(markerLayer.querySelectorAll("button")).find(button => button.dataset.recordIds?.split(",").includes(record.id));
      if (!marker) return;
      marker.focus({ preventScroll: true });
      if (marker.classList.contains("map-cluster")) {
        const members = state.records.filter(item => marker.dataset.recordIds.split(",").includes(item.id));
        showGroup(members);
        const selected = popup.querySelector('[data-record-id="' + record.id + '"]');
        selected?.focus();
      } else openRecord(record, marker);
    });
  }

  HK.map = { start, setRecords, focus };
}());
