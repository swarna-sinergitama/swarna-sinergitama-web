(() => {
  const PV = window.SWARNA_PREVIEW;
  const ROOT = document.body.dataset.root || "";
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const clean = (p) => String(p || "").replace(/^(\.\.\/|\/)+/, "");
  const asset = (p) => (PV ? PV.img[clean(p)] || "" : ROOT + clean(p));
  const params = () => new URLSearchParams(PV ? location.hash.split("?")[1] || "" : location.search);
  const link = (page, q = "") => PV ? `#${page || "home"}${q ? "?" + q : ""}` : `${page ? ROOT + page + "/" : ROOT || "./"}${q ? "?" + q : ""}`;
  const postLink = (slug) => PV ? `#post?slug=${slug}` : `${ROOT}articles/${slug}/`;
  const load = async (name) => {
    if (PV) return PV[name];
    const r = await fetch(`${ROOT}assets/data/${name}.json`, { cache: "no-cache" });
    if (!r.ok) throw new Error(name);
    return r.json();
  };
  const fail = (el, what) => { el.innerHTML = `<p class="empty">The ${what} could not load. Please refresh the page.</p>`; };

  const burger = $(".burger");
  burger?.addEventListener("click", () => burger.setAttribute("aria-expanded", $(".menu").classList.toggle("open")));

  /* Home */
  const FIELDS = [
    ["General Laboratory Equipment", "witeg-rotary-evaporator-witegvapor.png"],
    ["Life Science & Biotechnology", "infitek-fluorescence-microscope-msc-f201t.png"],
    ["Medical & Clinic Diagnostics", "labtron-hematology-analyzer-lhta-a10.png"],
    ["Geoscience & Geotechnical Testing", "hira-sieve-shaker-1.png"],
    ["Civil Engineering & Construction Materials Testing", "hira-concrete-compression-testing-machine-1.png"],
    ["Cold Chain & Storage", "cold-storage-1.jpeg"],
  ];
  async function home() {
    const wall = $("#wall"), fields = $("#fields");
    if (!wall) return;
    const all = await load("products");
    const seen = new Set(), pick = [];
    // one photo per brand-and-topic mix, spread across the catalogue
    for (let i = 3; pick.length < 15 && i < all.length * 7; i += 7) {
      const p = all[i % all.length];
      if (!seen.has(p.img) && /\.png$/.test(p.img)) { seen.add(p.img); pick.push(p); }
    }
    wall.innerHTML = [0, 1, 2].map((c) => {
      const tiles = (hidden) => pick.slice(c * 5, c * 5 + 5).map((p) =>
        `<a href="${link("catalog", "product=" + encodeURIComponent(p.id))}" ${hidden ? 'aria-hidden="true" tabindex="-1"' : ""}><img src="${asset(p.img)}" alt="${esc(p.title)}"></a>`).join("");
      return `<div class="col">${tiles(false)}${tiles(true)}</div>`;
    }).join("");
    fields.innerHTML = FIELDS.map(([name, img]) => {
      const n = all.filter((p) => p.topic === name).length;
      return `<a class="field" href="${link("catalog", "topic=" + encodeURIComponent(name))}"><img loading="lazy" src="${asset("assets/img/katalog/" + img)}" alt=""><div><h3>${esc(name)}</h3><span>${n} ${n === 1 ? "product" : "products"}</span></div></a>`;
    }).join("");
  }

  /* Catalog */
  async function catalog() {
    const grid = $("#grid");
    if (!grid) return;
    let all;
    try { all = await load("products"); } catch { return fail(grid, "catalog"); }
    const q = $("#q"), brand = $("#brand"), origin = $("#origin"), sort = $("#sort"), more = $("#more"), dlg = $("#drawer");
    let topic = "", shown = 24, list = [];
    const options = (el, key, label) => el.innerHTML = `<option value="">${label}</option>` +
      [...new Set(all.map((p) => p[key]).filter(Boolean))].sort().map((v) => `<option>${esc(v)}</option>`).join("");
    options(brand, "brand", "All brands");
    options(origin, "origin", "All countries");
    const topics = [...new Set(all.map((p) => p.topic).filter(Boolean))];
    $("#topics").innerHTML = ["", ...topics].map((t) =>
      `<button type="button" data-topic="${esc(t)}"><span>${esc(t || "Everything")}</span><span>${t ? all.filter((p) => p.topic === t).length : all.length}</span></button>`).join("");

    function readUrl() {
      const u = params();
      topic = u.get("topic") || ""; q.value = u.get("q") || "";
      brand.value = u.get("brand") || ""; origin.value = u.get("origin") || ""; sort.value = u.get("sort") || "";
    }
    function writeUrl(product) {
      if (PV) return;
      const u = new URLSearchParams();
      Object.entries({ topic, q: q.value, brand: brand.value, origin: origin.value, sort: sort.value, product }).forEach(([k, v]) => v && u.set(k, v));
      history.replaceState(null, "", u.size ? "?" + u : location.pathname);
    }
    function render() {
      const words = q.value.toLowerCase().split(/\s+/).filter(Boolean);
      list = all.filter((p) => {
        const text = [p.title, p.meta, p.desc, p.topic, p.kbki, ...(p.tags || [])].join(" ").toLowerCase();
        return (!topic || p.topic === topic) && (!brand.value || p.brand === brand.value) &&
          (!origin.value || p.origin === origin.value) && words.every((w) => text.includes(w));
      });
      if (sort.value) list.sort((a, b) => a.title.localeCompare(b.title) * (sort.value === "za" ? -1 : 1));
      document.querySelectorAll("#topics button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.topic === topic));
      $("#count").textContent = `${list.length} ${list.length === 1 ? "product" : "products"}`;
      $("#reset").hidden = !(topic || q.value || brand.value || origin.value || sort.value);
      grid.innerHTML = list.slice(0, shown).map((p) => {
        const spec = Object.entries(p.specs || {})[0];
        const flag = p.badge && p.badge !== "Import" ? `<span class="flag">${esc(p.badge)}</span>` : "";
        return `<button type="button" class="card" data-id="${esc(p.id)}"><img loading="lazy" src="${asset(p.img)}" alt="">${flag}<span class="who">${esc([p.brand, p.origin].filter(Boolean).join(", "))}</span><h3>${esc(p.title)}</h3>${spec ? `<span class="spec">${esc(spec[0])}: ${esc(spec[1])}</span>` : ""}</button>`;
      }).join("") || `<p class="empty">No products match. Try a shorter search word or clear the filters.</p>`;
      more.hidden = list.length <= shown;
    }
    const update = () => { shown = 24; render(); writeUrl(); };
    function open(id) {
      const p = all.find((x) => x.id === id);
      if (!p) return;
      const imgs = p.imgs?.length ? p.imgs : [p.img];
      const mail = `mailto:swarna.sinergitama@gmail.com?subject=${encodeURIComponent("Quote request: " + p.title)}&body=${encodeURIComponent(`Hello Swarna,\n\nPlease send me a quotation for:\n${p.title}\nQuantity: \nInstitution: \n`)}`;
      $("#detail").innerHTML = `<img class="stage" src="${asset(imgs[0])}" alt="${esc(p.title)}">
        ${imgs.length > 1 ? `<div class="thumbs">${imgs.map((s, i) => `<button type="button" aria-label="Photo ${i + 1}" aria-pressed="${!i}"><img src="${asset(s)}" alt=""></button>`).join("")}</div>` : ""}
        <h2>${esc(p.title)}</h2>
        <p>${esc([p.brand, p.origin].filter(Boolean).join(", "))}</p>
        <p class="lead">${esc(p.desc)}</p>
        <div class="actions"><a class="btn btn-red" href="${mail}">Ask for a quote</a>${p.inaproc ? `<a class="btn" href="${esc(p.inaproc)}" target="_blank" rel="noopener noreferrer">View on INAPROC</a>` : ""}</div>
        <table><caption hidden>Specifications</caption>${[...Object.entries(p.specs || {}), ["Warranty", p.warranty], ["KBKI code", p.kbki]].filter(([, v]) => v && v !== "-").map(([k, v]) => `<tr><th scope="row">${esc(k)}</th><td>${esc(v)}</td></tr>`).join("")}</table>`;
      $("#detail").querySelectorAll(".thumbs button").forEach((b, i, bs) => b.addEventListener("click", () => {
        $(".stage").src = asset(imgs[i]);
        bs.forEach((x) => x.setAttribute("aria-pressed", x === b));
      }));
      if (!dlg.open) dlg.showModal();
      dlg.scrollTop = 0;
      writeUrl(id);
    }
    grid.addEventListener("click", (e) => { const c = e.target.closest(".card"); if (c) open(c.dataset.id); });
    $("#topics").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) { topic = b.dataset.topic; update(); } });
    q.addEventListener("input", update);
    [brand, origin, sort].forEach((el) => el.addEventListener("change", update));
    $("#reset").addEventListener("click", () => { topic = q.value = brand.value = origin.value = sort.value = ""; update(); });
    more.addEventListener("click", () => { shown += 24; render(); });
    $(".close").addEventListener("click", () => dlg.close());
    dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); });
    dlg.addEventListener("close", () => writeUrl());
    const start = () => { const id = params().get("product"); readUrl(); shown = 24; render(); if (id) open(id); };
    if (PV) addEventListener("hashchange", () => { dlg.close(); if (location.hash.startsWith("#catalog")) start(); });
    start();
  }

  /* Articles */
  const date = (d) => d ? new Date(d + "T00:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "Coming soon";
  const story = (a, feature) => {
    const tag = a.slug && !a.soon ? "a" : "div";
    return `<${tag} class="story${feature ? " feature" : ""}" ${tag === "a" ? `href="${postLink(a.slug)}"` : ""}><div class="cover"><img loading="lazy" src="${asset(a.image)}" alt=""></div><div><span class="tag">${esc(a.topic)}</span><span class="when">${a.soon ? "Coming soon" : `${date(a.date)}, ${esc(a.minutes)} min read`}</span><h3>${esc(a.title)}</h3><p>${esc(a.summary)}</p></div></${tag}>`;
  };
  const sorted = (l) => l.slice().sort((a, b) => !!a.soon - !!b.soon || String(b.date).localeCompare(String(a.date)));
  async function articles() {
    const box = $("#stories"), teaser = $("#teaser");
    if (!box && !teaser) return;
    let list;
    try { list = sorted(await load("articles")); } catch { return fail(box || teaser, "articles"); }
    if (teaser) teaser.innerHTML = list.slice(0, 3).map((a) => story(a)).join("");
    if (!box) return;
    let pick = "";
    const render = () => {
      const l = list.filter((a) => !pick || a.topic === pick);
      box.innerHTML = l.map((a, i) => story(a, !i && !a.soon)).join("");
      document.querySelectorAll("#chips button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.t === pick));
    };
    $("#chips").innerHTML = ["", ...new Set(list.map((a) => a.topic))].map((t) => `<button type="button" data-t="${esc(t)}">${esc(t || "All topics")}</button>`).join("");
    $("#chips").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) { pick = b.dataset.t; render(); } });
    render();
  }

  /* Small Markdown reader for article pages */
  function markdown(src) {
    const inline = (s) => esc(s)
      .replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, (_, alt, url) => `<img src="${/^https?:/.test(url) ? url : asset(url)}" alt="${alt}">`)
      .replace(/\[([^\]]+)\]\((https?:[^)\s]+|mailto:[^)\s]+)\)/g, '<a href="$2">$1</a>')
      .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>").replace(/\*([^*]+)\*/g, "<em>$1</em>");
    return src.replace(/\r/g, "").split(/\n{2,}/).map((block) => {
      const b = block.trim(), lines = b.split("\n");
      let m;
      if (!b) return "";
      if ((m = b.match(/^(##+) (.*)$/))) return `<h${Math.min(m[1].length, 3)}>${inline(m[2])}</h${Math.min(m[1].length, 3)}>`;
      if ((m = b.match(/^!\[([^\]]*)\]\([^)]+\)$/))) return `<figure>${inline(b)}<figcaption>${esc(m[1])}</figcaption></figure>`;
      if (lines.every((l) => /^[-*] /.test(l))) return `<ul>${lines.map((l) => `<li>${inline(l.slice(2))}</li>`).join("")}</ul>`;
      if (lines.every((l) => /^\d+\. /.test(l))) return `<ol>${lines.map((l) => `<li>${inline(l.replace(/^\d+\. /, ""))}</li>`).join("")}</ol>`;
      if (lines.length > 1 && lines.every((l) => l.startsWith("|"))) {
        const rows = lines.filter((l) => !/^\|[\s:|-]+$/.test(l)).map((l) => l.replace(/^\||\|$/g, "").split("|"));
        return `<table>${rows.map((r, i) => `<tr>${r.map((c) => i ? `<td>${inline(c.trim())}</td>` : `<th>${inline(c.trim())}</th>`).join("")}</tr>`).join("")}</table>`;
      }
      return `<p>${inline(lines.join(" "))}</p>`;
    }).join("");
  }
  async function post() {
    const el = $("#post");
    if (!el) return;
    const show = async () => {
      const fromPath = location.pathname.match(/\/articles\/([^/]+)\/?(?:index\.html)?$/);
      const slug = params().get("slug") || (!PV && fromPath && fromPath[1] !== "post.html" ? fromPath[1] : "");
      try {
        const a = (await load("articles")).find((x) => x.slug === slug && !x.soon);
        if (!a) throw new Error("missing");
        let text;
        if (PV) text = PV.md[a.slug];
        else {
          const r = await fetch(`${ROOT}assets/articles/${a.slug}.md`, { cache: "no-cache" });
          if (!r.ok) throw new Error("missing");
          text = await r.text();
        }
        document.title = `${a.title} | Swarna`;
        el.innerHTML = `<a href="${link("articles")}">Back to all articles</a><h1>${esc(a.title)}</h1><p>${date(a.date)}, ${esc(a.minutes)} min read</p>${markdown(text)}`;
      } catch {
        el.innerHTML = `<p class="empty">This article is not available. <a href="${link("articles")}">See all articles</a>.</p>`;
      }
    };
    if (PV) addEventListener("hashchange", () => location.hash.startsWith("#post") && show());
    if (!PV || location.hash.startsWith("#post")) show();
  }

  /* Contact */
  $("#contactForm")?.addEventListener("submit", (e) => {
    e.preventDefault();
    const v = (id) => $("#" + id).value.trim();
    $("#formHint").textContent = "Opening your email app. Press send there to finish.";
    location.href = `mailto:imran@swarnacorp.co.id?subject=${encodeURIComponent("[Website Inquiry] " + v("name"))}&body=${encodeURIComponent(`Name: ${v("name")}\nEmail: ${v("email")}\n\nMessage:\n${v("message")}\n`)}`;
  });

  home(); catalog(); articles(); post();
})();
