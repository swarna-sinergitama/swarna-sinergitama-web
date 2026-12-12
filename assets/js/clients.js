(() => {
  const PV = window.SWARNA_PREVIEW;
  const ROOT = document.body.dataset.root || "";
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const asset = (p) => (PV ? PV.img[p] || "" : ROOT + p);
  // Free, keyless light basemap (OpenFreeMap, OpenStreetMap data). To change the look, swap this one address.
  const STYLE = "https://tiles.openfreemap.org/styles/positron";
  const SERVICES = [
    { id: "supply", label: "Equipment supply" },
    { id: "setup", label: "Lab setup and support" },
    { id: "consult", label: "Technical consultation" },
  ];
  const TYPES = {
    university: { label: "University", color: "#51602D" },
    lab: { label: "Government laboratory", color: "#DD4C35" },
    research: { label: "Research institute", color: "#27301A" },
  };
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const svcLabel = (id) => SERVICES.find((s) => s.id === id)?.label || id;

  const root = $("#clist");
  if (!root) return;
  let clients = [], map = null, markers = [];
  let service = "", from = 0, to = 0, selected = "", minY = 0, maxY = 0;

  const inRange = (p) => p.year >= from && p.year <= to;
  const matches = (p) => inRange(p) && (!service || p.services.includes(service));
  const shown = (c) => c.projects.filter(matches);
  const visible = () => clients.filter((c) => shown(c).length);
  const plural = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;
  const years = (ps) => { const y = ps.map((p) => p.year); const a = Math.min(...y), b = Math.max(...y); return a === b ? `${a}` : `${a} to ${b}`; };

  /* ---------- controls ---------- */
  function renderControls() {
    const base = clients.flatMap((c) => c.projects).filter(inRange);
    const all = [{ id: "", label: "All services", n: base.length }, ...SERVICES.map((s) => ({ ...s, n: base.filter((p) => p.services.includes(s.id)).length }))];
    $("#svc").innerHTML = all.map((s) =>
      `<button type="button" class="svc-b" data-s="${s.id}" aria-pressed="${s.id === service}"><span>${esc(s.label)}</span><b>${s.n}</b><span class="bar"><i style="width:${base.length ? (s.n / base.length) * 100 : 0}%"></i></span></button>`).join("");
    $("#fromLabel").textContent = from; $("#toLabel").textContent = to;
  }

  function renderSummary() {
    const v = visible(), n = v.reduce((a, c) => a + shown(c).length, 0);
    const total = clients.reduce((a, c) => a + c.projects.length, 0);
    const prov = new Set(v.map((c) => c.province)).size;
    $("#summary").textContent = n
      ? `Showing ${n} of ${total} projects for ${plural(v.length, "institution")} in ${plural(prov, "province")}.`
      : "No projects match these filters. Choose All services or widen the years.";
  }

  /* ---------- list ---------- */
  function renderList() {
    const v = visible().sort((a, b) => Math.min(...shown(b).map((p) => p.year)) - Math.min(...shown(a).map((p) => p.year)) || a.name.localeCompare(b.name));
    root.innerHTML = v.map((c) => {
      const ps = shown(c).sort((a, b) => b.year - a.year), open = c.id === selected;
      return `<li><button type="button" class="c-item" data-id="${c.id}" aria-expanded="${open}" aria-controls="d-${c.id}">
        <img src="${asset(c.logo)}" alt="" loading="lazy">
        <span class="c-text"><strong>${esc(c.name)}</strong><span>${esc(c.city)}, ${esc(c.province)}</span><span class="c-meta"><i style="background:${TYPES[c.type].color}"></i>${plural(ps.length, "project")}, ${years(ps)}</span></span></button>
        <ul class="c-detail" id="d-${c.id}" ${open ? "" : "hidden"}>${ps.map((p) => `<li><b>${p.year}</b><span>${esc(p.title)}<span class="tags">${p.services.map((s) => `<em>${esc(svcLabel(s))}</em>`).join("")}</span></span></li>`).join("")}</ul></li>`;
    }).join("");
  }

  /* ---------- timeline ---------- */
  function renderTimeline() {
    const ys = Array.from({ length: maxY - minY + 1 }, (_, i) => minY + i);
    const rows = visible().sort((a, b) => a.projects[0].year - b.projects[0].year || a.name.localeCompare(b.name));
    const tl = $("#tl");
    tl.style.setProperty("--n", ys.length);
    tl.innerHTML = `<div class="tl-row tl-head"><span></span>${ys.map((y) => `<span class="${y < from || y > to ? "off" : ""}">${y}</span>`).join("")}</div>` +
      rows.map((c) => `<div class="tl-row ${c.id === selected ? "sel" : ""}"><button type="button" class="tl-name" data-id="${c.id}">${esc(c.name)}</button>${ys.map((y) => {
        const p = c.projects.find((x) => x.year === y);
        const cls = y < from || y > to ? "off" : "";
        if (!p) return `<span class="${cls}"></span>`;
        const live = matches(p);
        return `<span class="${cls}"><button type="button" class="dot ${live ? "" : "ghost"}" data-id="${c.id}" style="--c:${TYPES[c.type].color}" aria-label="${esc(c.name)}, ${y}: ${esc(p.title)}" title="${esc(c.name)}, ${y}: ${esc(p.title)}"></button></span>`;
      }).join("")}</div>`).join("");
  }

  /* ---------- map ---------- */
  function boundsOf(list) {
    const b = new maplibregl.LngLatBounds();
    list.forEach((c) => b.extend([c.lon, c.lat]));
    return b;
  }
  function fit(list, opts = {}) {
    if (!map || !list.length) return;
    map.fitBounds(boundsOf(list), { padding: { top: 60, bottom: 60, left: 60, right: 60 }, maxZoom: 11, duration: calm ? 0 : 700, ...opts });
  }
  function pin(c) {
    const n = shown(c).length, size = 24 + (n - 1) * 8;
    const el = document.createElement("button");
    el.type = "button"; el.className = "pin" + (c.id === selected ? " sel" : "");
    el.style.cssText = `width:${size}px;height:${size}px;--c:${TYPES[c.type].color};z-index:${c.id === selected ? 3 : 1}`;
    el.setAttribute("aria-label", `${c.name}, ${plural(n, "project")}`);
    el.innerHTML = `<i></i><span class="lbl">${esc(c.name)}</span>`;
    el.addEventListener("click", () => select(c.id));
    return el;
  }
  function renderMarkers() {
    if (!map) return;
    markers.forEach((m) => m.remove()); markers = [];
    const groups = [];
    visible().forEach((c) => {
      const pt = map.project([c.lon, c.lat]);
      const g = groups.find((g) => Math.hypot(g.x - pt.x, g.y - pt.y) < 42);
      g ? g.items.push(c) : groups.push({ x: pt.x, y: pt.y, items: [c] });
    });
    groups.forEach((g) => {
      let el, lng, lat;
      if (g.items.length === 1) { const c = g.items[0]; el = pin(c); lng = c.lon; lat = c.lat; }
      else {
        lng = g.items.reduce((a, c) => a + c.lon, 0) / g.items.length;
        lat = g.items.reduce((a, c) => a + c.lat, 0) / g.items.length;
        el = document.createElement("button"); el.type = "button"; el.className = "cluster";
        el.textContent = g.items.length;
        el.setAttribute("aria-label", `${g.items.length} institutions close together: ${g.items.map((c) => c.name).join(", ")}. Zoom in.`);
        el.addEventListener("click", () => fit(g.items, { padding: 90, maxZoom: 12 }));
      }
      markers.push(new maplibregl.Marker({ element: el }).setLngLat([lng, lat]).addTo(map));
    });
  }
  function note(text) { const n = $("#mapNote"); n.textContent = text; n.hidden = !text; }
  function initMap() {
    if (!window.maplibregl) return note("The map could not load. The list and timeline still show every project.");
    try {
      map = new maplibregl.Map({
        container: "map", style: STYLE, minZoom: 3, maxZoom: 14, cooperativeGestures: true,
        bounds: boundsOf(clients), fitBoundsOptions: { padding: 60 }, attributionControl: { compact: true },
      });
    } catch { return note("The map could not start in this browser. The list and timeline still show every project."); }
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");
    map.on("zoomend", renderMarkers);
    map.on("load", renderMarkers);
    map.on("error", (e) => { if (e?.error && /style|fetch|Failed|network/i.test(String(e.error.message || e.error))) note("Map tiles could not load. Locations are still shown below."); });
    let last = 0;
    new ResizeObserver(([e]) => { const w = e.contentRect.width; if (w && !last) { map.resize(); fit(visible(), { duration: 0 }); } last = w; }).observe($("#map"));
    renderMarkers();
  }

  /* ---------- state ---------- */
  function select(id) {
    selected = selected === id ? "" : id;
    renderAll(false);
    const c = clients.find((x) => x.id === selected);
    if (c && map) map.flyTo({ center: [c.lon, c.lat], zoom: Math.max(map.getZoom(), 9), essential: false, duration: calm ? 0 : 900 });
    root.querySelector(`[data-id="${selected}"]`)?.scrollIntoView({ block: "nearest" });
  }
  function renderAll(refit = true) {
    if (selected && !visible().some((c) => c.id === selected)) selected = "";
    renderControls(); renderSummary(); renderList(); renderTimeline(); renderMarkers();
    if (refit) fit(visible());
  }

  async function start() {
    try {
      const r = PV ? PV.clients : await (await fetch(`${ROOT}assets/data/clients.json`, { cache: "no-cache" })).json();
      clients = r;
    } catch { root.innerHTML = `<li class="empty">The client list could not load. Please refresh the page.</li>`; return; }
    const ys = clients.flatMap((c) => c.projects.map((p) => p.year));
    minY = from = Math.min(...ys); maxY = to = Math.max(...ys);
    for (const id of ["from", "to"]) { const el = $("#" + id); el.min = minY; el.max = maxY; el.value = id === "from" ? minY : maxY; }
    $("#legend").innerHTML = Object.values(TYPES).map((t) => `<li><i style="background:${t.color}"></i>${t.label}</li>`).join("");
    $("#svc").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) { service = b.dataset.s; renderAll(); } });
    $("#from").addEventListener("input", (e) => { from = Math.min(+e.target.value, to); e.target.value = from; renderAll(); });
    $("#to").addEventListener("input", (e) => { to = Math.max(+e.target.value, from); e.target.value = to; renderAll(); });
    root.addEventListener("click", (e) => { const b = e.target.closest(".c-item"); if (b) select(b.dataset.id); });
    $("#tl").addEventListener("click", (e) => { const b = e.target.closest("[data-id]"); if (b) select(b.dataset.id); });
    $("#showAll").addEventListener("click", () => fit(visible()));
    renderAll(false);
    initMap();
  }
  start();
})();
