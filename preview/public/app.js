"use strict";
(async () => {
  const $ = (s, r = document) => r.querySelector(s),
    $$ = (s, r = document) => [...r.querySelectorAll(s)],
    main = $("#main"),
    drawer = $("#drawer"),
    body = $("#drawer-body"),
    money = (n) =>
      new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 0,
      }).format(n),
    arrow = "↗",
    esc = (s) =>
      String(s).replace(
        /[&<>"']/g,
        (c) =>
          ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;",
          })[c],
      ),
    img = (v, s = "") => `/assets/${v.image}${s}.webp`,
    link = (p, v) => `/product/${p.id}${v ? "?variant=" + v.id : ""}`,
    q = new URLSearchParams(location.search),
    safeStore = {
      get: (k) => {
        try {
          return JSON.parse(localStorage.getItem(k) || "null");
        } catch {
          return null;
        }
      },
      set: (k, v) => {
        try {
          localStorage.setItem(k, JSON.stringify(v));
        } catch {}
      },
    };
  let cart = [],
    wish = [],
    cat,
    products,
    hero,
    toastTimer,
    lastFocus,
    mode;
  async function api(path, data) {
    let res = await fetch(
      "/api/" + path,
      data === undefined
        ? {}
        : {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(data),
          },
    );
    let j = await res.json();
    if (!res.ok) throw Error(j.error || "Request failed");
    return j;
  }
  function toast(t) {
    $("#drawer-status").textContent = drawer.open ? t : "";
    $("#toast").textContent = t;
    $("#toast").classList.add("visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(
      () => $("#toast").classList.remove("visible"),
      3600,
    );
  }
  function updateCart() {
    $("#count").textContent = cart.reduce((s, x) => s + x.qty, 0);
    if (mode === "bag" && drawer.open) bag();
    if ($("#full-bag")) bag($("#full-bag"));
  }
  function updateWish() {
    $$("[data-wish]").forEach((b) => {
      b.setAttribute("aria-pressed", wish.includes(b.dataset.wish));
      b.textContent = wish.includes(b.dataset.wish) ? "♥" : "♡";
    });
  }
  let cartBusy = false;
  async function add(items) {
    if (cartBusy) return;
    cartBusy = true;
    try {
      cart = (await api("cart", { items })).items;
      updateCart();
      open("bag");
    } catch (e) {
      toast(e.message);
    } finally {
      cartBusy = false;
    }
  }
  function open(m) {
    if (!drawer.open) {
      lastFocus = document.activeElement;
      drawer.showModal();
    }
    mode = m;
    $("#drawer-status").textContent = "";
    drawer.dataset.mode = m;
    $("#drawer-title").textContent = {
      bag: "Your bag",
      search: "Find an object",
      menu: "Menu",
      shop: "Shop objects",
      filters: "Filter products",
      quick: "Quick shop",
    }[m];
    if (m === "bag") bag();
    if (m === "search") {
      body.innerHTML =
        '<form action="/search" method="get"><label class="label" for="searchinput">Search products and collections</label><input name="q" id="searchinput" class="searchbox" type="search" placeholder="Try audio or keyboard" maxlength="120" autocomplete="off"><button class="btn">See all results</button></form><div id="results" aria-live="polite"></div>';
      const input = $("#searchinput");
      function results() {
        const term = input.value.trim().toLowerCase();
        const hits = matching(term).slice(0, 5);
        const groups = Object.keys(categories).filter(
          (name) => term && name.toLowerCase().includes(term),
        );
        $("#results").innerHTML =
          hits
            .map(
              (p) =>
                `<a class="search-result" href="${link(p)}"><img src="${img(p.variants[0], "-420")}" alt="" width="48" height="48"><span>${p.name}<br><small>${p.tag}</small></span></a>`,
            )
            .join("") +
          groups
            .map(
              (name) =>
                `<a class="search-result" href="${categoryLink(name)}">${name} collection</a>`,
            )
            .join("") +
          (!hits.length && !groups.length
            ? '<p class="empty">No matches. Try a product name or category.</p>'
            : "");
      }
      input.addEventListener("input", results);
      results();
      input.focus();
    }
    if (m === "menu" || m === "shop") {
      const links = [
        ["Shop all", "/collection"],
        ...Object.keys(categories).map((name) => [name, categoryLink(name)]),
        ["Systems", "/collections/systems"],
      ];
      if (m === "menu")
        links.push(
          ["Studio", "/configure"],
          ["Journal", "/journal"],
          ["About", "/about"],
          ["Wishlist", "/wishlist"],
          ["Support", "/support"],
          ["Account", "/account"],
        );
      body.innerHTML = `<div class="mega-grid"><nav class="mega-links" aria-label="Shop navigation">${links.map(([label, url]) => `<a href="${url}">${label}</a>`).join("")}</nav>${campaigns
        .slice(0, 2)
        .map(
          (c) =>
            `<a class="mega-photo" href="/product/${c.product}">${art(c.image, c.alt)}${c.name}</a>`,
        )
        .join("")}</div>`;
    }
    motion?.panel(body);
  }
  function bag(target = body) {
    target.innerHTML = cart.length
      ? cart
          .map(
            (x) =>
              `<div class="cart-row"><img src="/assets/${x.image}.webp" alt="${x.name}"><div><h3>${x.name}</h3><small>${x.variant}</small><p>${money(x.price * x.qty)}</p><div class="qty"><button data-cart="${x.p}:${x.v}:${x.qty - 1}" aria-label="Decrease quantity">−</button><span>${x.qty}</span><button data-cart="${x.p}:${x.v}:${x.qty + 1}" aria-label="Increase quantity">+</button><button class="remove" data-cart="${x.p}:${x.v}:0">Remove</button></div></div></div>`,
          )
          .join("") +
        `<div class="price-line" style="margin-top:24px"><strong>Subtotal</strong><strong>${money(cart.reduce((s, x) => s + x.qty * x.price, 0))}</strong></div><a class="btn" href="/checkout">Demo checkout ${arrow}</a>${target === body ? '<a class="btn outline" href="/cart">View full bag</a>' : ""}<p class="status-note">Simulation only. No real orders or payments.</p>`
      : '<p class="empty">Your bag is empty.</p><a class="btn" href="/collection">Explore objects ↗</a>';
  }
  function swatches(p, selected) {
    return `<div class="swatches" role="group" aria-label="Finish">${p.variants.map((v) => `<button class="swatch" style="--sw:${v.hex}" data-variant="${v.id}" aria-pressed="${v.id === selected.id}" aria-label="${v.name}${v.stock ? "" : " (sold out)"}" title="${v.name}${v.stock ? "" : " — sold out"}"></button>`).join("")}</div>`;
  }
  function card(p, v = p.variants[0]) {
    const finishLinks = p.variants
      .map(
        (variant) =>
          `<a style="--sw:${variant.hex}" class="mini-swatch" href="${link(p, variant)}" aria-label="${p.name}, ${variant.name}" title="${variant.name}"></a>`,
      )
      .join("");
    const [alternate, view] = angles[v.image];
    return `<article class="card" data-angle-card data-flip-id="${p.id}"><div class="card-views"><a class="card-img" href="${link(p, v)}">${art(v.image, p.name + " in " + v.name, "primary")}${art(alternate, "", "alternate")}<span class="card-view-caption" aria-hidden="true">${view}</span></a><button class="angle-toggle" type="button" data-angle-toggle aria-pressed="false" aria-label="Alternate view of ${p.name} · ${view}">Angle <span aria-hidden="true">↗</span></button></div><button class="wish" data-wish="${p.id}" aria-label="Save ${p.name}" aria-pressed="false">♡</button><div class="card-meta"><div><small>${p.tag}</small><h3><a href="${link(p, v)}">${p.name}</a></h3></div><span class="price">${money(v.price)}</span></div><div class="card-end"><div class="card-swatches">${finishLinks}</div><button class="quick" data-quick="${p.id}" data-finish="${v.id}">Quick shop <span>+</span></button></div></article>`;
  }
  const specs = (p) =>
    `<table class="spec-table"><tbody>${Object.entries(p.specs)
      .map(([k, v]) => `<tr><th scope="row">${k}</th><td>${v}</td></tr>`)
      .join("")}</tbody></table>`;
  const faq = `<div class="faq"><details><summary>Is this a real product?</summary><p>No. FORMANT is a fictional industrial-design and commerce concept. Hardware specifications and prices are illustrative.</p></details><details><summary>Can I place an order?</summary><p>No. The demo checkout does not process payments or create orders.</p></details><details><summary>Are the product images photographs of real hardware?</summary><p>They are generated concept images, including the accessory photography studies.</p></details><details><summary>Does the site support international markets?</summary><p>The demo uses INR. Currency, tax, shipping and payment settings must be configured by a real merchant in Shopify.</p></details></div>`;
  function head(k, t, d) {
    return `<section class="pagehead"><span class="eyebrow">${k}</span><h1>${t}</h1><p>${d}</p></section>`;
  }
  function footer() {
    $("#footer").innerHTML =
      `<div class="foot-grid"><div><h3>Notes from the studio.</h3><p>Design notes and new objects. Demo signup only.</p><form class="newsletter" data-form="newsletter"><input type="email" name="email" aria-label="Email for newsletter" placeholder="Email address" required><button aria-label="Subscribe">↗</button></form></div><nav aria-label="Shop"><small>Explore</small><a href="/collection">Collection</a><a href="/configure">Studio</a><a href="/campaign">Campaign gallery</a><a href="/journal">Journal</a><a href="/wishlist">Wishlist</a><a href="/account">Account</a></nav><nav aria-label="Information"><small>FORMANT</small><a href="/about">About</a><a href="/support">Support</a><a href="/contact">Contact</a><a href="/shipping">Shipping</a><a href="/returns">Returns</a><a href="/privacy">Privacy</a><a href="/terms">Terms</a></nav></div><div class="footer-word" aria-hidden="true" data-motion-reveal>FORMANT</div><div class="foot-bottom"><span>FORMANT · Fictional design concept</span><span>India · INR</span></div>`;
  }
  const {
    campaigns,
    angles,
    story,
    systems,
    articles,
    products: editorial,
    support,
    art,
    matrix,
    campaignScene,
    campaignMarkup,
    additionalViews,
  } = window.FormantContent;
  const motion = window.FormantMotion;
  const sectionLead = (label, title, action = "") =>
    `<div class="sectionhead" data-motion-reveal><div><span class="eyebrow">${label}</span><h2>${title}</h2></div>${action}</div>`;
  const categoryLink = (category) => "/collections/" + category.toLowerCase();
  function journalCards() {
    return Object.entries(articles)
      .map(
        ([id, a]) =>
          `<article><a href="/journal/${id}">${art(a.image, a.alt)}<h3>${a.title}</h3></a><p>${a.summary}</p></article>`,
      )
      .join("");
  }
  function objectStory() {
    return `<section class="object-story" aria-labelledby="object-story-title">
      <header class="section story-intro"><div><span class="eyebrow">FORMANT / Object studies</span><h2 id="object-story-title">In profile.</h2></div><p>Six objects, six ways of looking at them. Go from the speaker grille to the lead that ties the desk together.</p></header>
      <div class="object-stage">
        <nav class="object-index" aria-label="Object chapters">${story.map((scene, index) => `<a href="#study-${scene.product}" data-object-link><span>${String(index + 1).padStart(2, "0")}</span>${scene.name}</a>`).join("")}</nav>
        <div class="object-deck">${story
          .map((scene, index) => {
            const number = String(index + 1).padStart(2, "0");
            return `<article class="object-scene" id="study-${scene.product}" data-object-scene>
          <figure class="object-figure">${art(scene.image, scene.alt, "object-photo")}<span class="object-frame" aria-hidden="true"></span></figure>
          <div class="object-copy"><div class="object-meta"><span>${scene.category}</span><span>${number} / 06</span></div><div class="object-name">${scene.name}</div><div class="object-caption"><h3>${scene.heading}</h3><p>${scene.copy}</p><a href="/product/${scene.product}">Explore ${scene.name} <span aria-hidden="true">↗</span></a></div></div>
          </article>`;
          })
          .join("")}</div>
        <div class="object-progress" aria-hidden="true"><i></i></div>
      </div></section>`;
  }

  function wireCampaign() {
    const root = $("[data-preview-campaign]", main);
    const scene = $("#campaign-scene", root);
    let revision = 0;
    window.FormantCampaign.mount(root, (index) => {
      const version = ++revision;
      const displayed = $(".campaign-image", scene);
      const outgoing =
        displayed.complete && displayed.naturalWidth
          ? displayed.closest("picture")
          : $(".is-outgoing", scene);
      if (outgoing) {
        outgoing.classList.add("is-outgoing");
        outgoing.setAttribute("aria-hidden", "true");
      }
      scene.innerHTML = campaignScene(campaigns[index], index);
      if (outgoing) scene.append(outgoing);
      const current = $(".campaign-image", scene);
      const frame = current.closest("picture");
      frame.classList.add("is-arriving");
      const settled = () => {
        if (revision !== version) return;
        motion?.campaign(frame, $(".campaign-copy", scene));
        frame.classList.remove("is-arriving");
        if (outgoing)
          setTimeout(() => {
            if (revision === version) outgoing.remove();
          }, 900);
      };
      current.decode().then(settled, settled);
    });
  }

  function home() {
    const first = hero.variants[0];
    if (!$("[data-preview-campaign]", main)) main.innerHTML = campaignMarkup();
    main.insertAdjacentHTML(
      "beforeend",
      `      <div class="edition-strip"><span>Objects in frequency</span><span>FORMANT / The collection</span><a href="#objects">Explore the collection</a></div>
      <section class="section manifesto"><div class="manifesto-label"><span class="eyebrow">The FORMANT approach</span>${matrix}</div><div data-motion-reveal><h2>Technology,<br>considered.</h2><p>Six objects for the desk, the room and the hours between. Each begins with the way you use it.</p><a class="textlink" href="/design-philosophy">Our design philosophy</a></div></section>
      <section id="objects" class="section feature-collection">${sectionLead("The collection", "Objects for every day.", '<a class="textlink" href="/collection">View all six objects</a>')}<div class="shelf">${products
        .slice(0, 4)
        .map((item) => card(item))
        .join("")}</div></section>
      ${objectStory()}
      <section class="section finish-editorial"><div class="finish-media">${art(first.image, "Field / 01 in Carbon", "finish-photo")}</div><div class="finish-copy"><span class="eyebrow">Field / 01 · Finishes</span><h2>Find your finish.</h2><div class="price-line"><strong id="finish-name">${first.name}</strong><span id="hero-price">${money(first.price)}</span></div>${swatches(hero, first)}<p id="hero-stock" class="status-note" role="status">Available in demo</p><a id="hero-buy" class="btn" href="${link(hero, first)}">View selected finish</a></div></section>
      <section class="section environments">${sectionLead("Shop by environment", "Give each object a place.", '<a class="textlink" href="/collections/systems">All systems</a>')}<div class="environment-grid">${systems
        .slice(0, 3)
        .map(
          (item) =>
            `<article><a href="/configure?system=${item.id}">${art(item.image, item.name)}<h3>${item.name}</h3></a><p>${item.copy}</p></article>`,
        )
        .join("")}</div></section>
      <section class="studio-feature">${art("studio", "Grid keyboard on a quiet workspace in daylight")}<div data-motion-reveal><span class="eyebrow">FORMANT Studio</span><h2>Put it together.</h2><p>Start with a curated system, choose your finishes and make room for the objects that fit.</p><a class="btn" href="/configure">Open the Studio</a></div></section>
      <section class="section materials-layout">${sectionLead("Materials and design", "A closer look.", '<a class="textlink" href="/materials">Explore materials</a>')}<div class="environment-grid">${[
        ["field-material", "Perforated face"],
        ["orbit-detail", "Brushed surface"],
        ["grid-detail", "Key and chassis"],
      ]
        .map(
          ([name, label]) =>
            `<figure>${art(name, label)}<figcaption>${label}</figcaption></figure>`,
        )
        .join("")}</div></section>
      <section class="section accessories-section">${sectionLead("Lift / 05 and Line / 06", "The finishing touches.", `<a class="textlink" href="${categoryLink("Accessories")}">Shop accessories</a>`)}<div class="shelf">${products
        .filter((p) => p.category === "Accessories")
        .map((item) => card(item))
        .join("")}</div></section>
      <section class="section journal-section">${sectionLead("Studio journal", "Notes on living with objects.", '<a class="textlink" href="/journal">Read the journal</a>')}<div class="environment-grid">${journalCards()}</div></section>`,
    );

    wireCampaign();
    const selector = $(".finish-editorial");
    function finish(id, changeURL) {
      const v = hero.variants.find((variant) => variant.id === id) || first;
      const photo = $(".finish-photo");
      photo.src = img(v);
      photo.srcset = `${img(v, "-420")} 420w, ${img(v, "-768")} 768w, ${img(v)} 1000w`;
      photo.alt = `Field / 01 in ${v.name}`;
      $("#finish-name").textContent = v.name;
      $("#hero-price").textContent = money(v.price);
      $("#hero-stock").textContent = v.stock
        ? "Available in demo"
        : "Sold out in demo";
      $("#hero-buy").href = link(hero, v);
      $$(".swatch", selector).forEach((b) =>
        b.setAttribute("aria-pressed", b.dataset.variant === v.id),
      );
      if (changeURL) {
        history.replaceState(null, "", "/?finish=" + v.id + "#finishes");
        motion?.image(photo);
      }
    }
    selector.id = "finishes";
    selector.addEventListener("click", ({ target }) => {
      const swatch = target.closest("[data-variant]");
      if (swatch) finish(swatch.dataset.variant, true);
    });
    finish(q.get("finish"), false);
  }
  const categories = {
    Audio: "Audio",
    Workspace: "Input",
    Wearables: "Wearable",
    Accessories: "Accessories",
  };
  const collectionImages = {
    Audio: ["campaign-field", "Field desktop speaker"],
    Workspace: ["campaign-grid", "Grid mechanical keyboard"],
    Wearables: ["campaign-orbit", "Orbit brushed steel ring"],
    Accessories: ["stand", "Lift speaker stand"],
    All: ["campaign-drift", "Drift earbud case"],
  };
  function matching(term) {
    const tokens = term.trim().toLowerCase().split(/\s+/).filter(Boolean);
    return products.filter((p) =>
      tokens.every((token) =>
        [
          p.name,
          p.tag,
          p.category,
          p.description,
          ...Object.keys(categories).filter(
            (k) => categories[k] === p.category,
          ),
        ]
          .join(" ")
          .toLowerCase()
          .includes(token),
      ),
    );
  }
  function collection(search = false) {
    const route = location.pathname;
    const category = route.startsWith("/collections/")
      ? Object.keys(categories).find(
          (value) => value.toLowerCase() === route.split("/").pop(),
        )
      : undefined;
    const raw = q.get("category") || "";
    const c =
      category ||
      Object.keys(categories).find((value) =>
        [value, categories[value]].includes(raw),
      ) ||
      "All";
    const term = (q.get("q") || "").slice(0, 120);
    const title = search
      ? "Search the collection."
      : c === "All"
        ? "Everyday objects."
        : c + ".";
    const copy = search
      ? ""
      : {
          Audio: "Listening, at the desk and away from it.",
          Workspace: "Objects for a more considered desk.",
          Wearables: "Personal technology on a smaller scale.",
          Accessories: "The parts that complete a setup.",
        }[c] ||
        "Six objects for your desk, your room and the hours in between.";
    const [picture, alt] = collectionImages[c];
    const values = [
      ...new Set(products.flatMap((p) => p.variants.map((v) => v.name))),
    ].sort();
    main.innerHTML =
      (search
        ? head("Collection search", title, copy)
        : `<section class="catalog-hero"><div><span class="eyebrow">The FORMANT collection</span><h1>${title}</h1><p>${copy}</p></div>${art(picture, alt, "", true)}</section>`) +
      `<section class="section collection-body">
      ${
        search
          ? `<form method="get" action="/search" class="full-search"><label for="full-query">Search products and collections</label><div><input class="field" type="search" id="full-query" name="q" value="${esc(term)}" maxlength="120"><button class="btn">Search</button></div></form><nav class="search-categories" aria-label="Matching collections">${Object.keys(
              categories,
            )
              .filter(
                (name) =>
                  term &&
                  name.toLowerCase().includes(term.trim().toLowerCase()),
              )
              .map(
                (name) =>
                  `<a href="${categoryLink(name)}">${name} collection</a>`,
              )
              .join("")}</nav>`
          : `<nav class="category-tabs" aria-label="Collections">${["All", ...Object.keys(categories)].map((name) => `<a ${name === c ? 'aria-current="page"' : ""} href="${name === "All" ? "/collection" : categoryLink(name)}">${name}</a>`).join("")}<a href="/collections/systems">Systems</a></nav>`
      }
      <div class="filterbar"><button class="btn outline" id="filters" aria-haspopup="dialog">Filters</button><p id="collection-count" role="status"></p><label for="sort">Sort by</label><select id="sort"><option value="featured">Featured</option><option value="price-low">Price: low to high</option><option value="price-high">Price: high to low</option><option value="name">Name</option></select></div><div class="shelf" id="collection-grid"></div><div id="collection-empty" hidden><p>No products match these filters.</p><button class="btn outline" id="clear-filters">Clear filters</button></div></section>`;
    const grid = $("#collection-grid");
    const sort = $("#sort");
    let state;
    function apply(animate = false) {
      state = new URLSearchParams(location.search);
      sort.value = state.get("sort") || "featured";
      if (!sort.value) sort.value = "featured";
      const maximum = Number(state.get("max"));
      const finish = state.get("finish");
      const list = (search ? matching(term) : products)
        .filter((p) => c === "All" || p.category === categories[c])
        .map((p) => ({
          p,
          selected: p.variants.find(
            (v) =>
              (!finish || v.name === finish) &&
              (!maximum || v.price <= maximum) &&
              (state.get("stock") !== "yes" || v.stock > 0),
          ),
        }))
        .filter(({ selected }) => selected);
      if (sort.value === "price-low")
        list.sort((a, b) => a.selected.price - b.selected.price);
      if (sort.value === "price-high")
        list.sort((a, b) => b.selected.price - a.selected.price);
      if (sort.value === "name")
        list.sort((a, b) => a.p.name.localeCompare(b.p.name));
      const render = () => {
        grid.innerHTML = list
          .map(({ p, selected }) => card(p, selected))
          .join("");
        updateWish();
      };
      if (animate && motion) motion.layout(grid, render);
      else render();
      $("#collection-count").textContent =
        `${list.length} ${list.length === 1 ? "object" : "objects"}`;
      $("#collection-empty").hidden = list.length > 0;
    }
    function commit() {
      history.pushState(null, "", route + (state.size ? "?" + state : ""));
      apply(true);
    }
    function set(key, value) {
      if (value) state.set(key, value);
      else state.delete(key);
    }
    sort.onchange = () => {
      set("sort", sort.value === "featured" ? "" : sort.value);
      commit();
    };
    $("#clear-filters").onclick = () => {
      ["finish", "max", "stock"].forEach((key) => state.delete(key));
      commit();
    };
    $("#filters").onclick = () => {
      open("filters");
      body.innerHTML = `<form id="filter-form" class="form"><label>Finish<select class="field" name="finish"><option value="">All finishes</option>${values.map((v) => `<option ${v === state.get("finish") ? "selected" : ""}>${v}</option>`).join("")}</select></label><label>Maximum price (₹)<input class="field" name="max" type="number" min="0" step="1" value="${Number(state.get("max")) || ""}"></label><label><input type="checkbox" name="stock" value="yes" ${state.get("stock") === "yes" ? "checked" : ""}> In stock only</label><button class="btn">Apply filters</button></form>`;
      $("#filter-form").onsubmit = (event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        for (const key of ["finish", "max", "stock"]) set(key, data.get(key));
        drawer.close();
        commit();
      };
    };
    window.addEventListener("popstate", () => apply());
    apply();
  }
  function product(p) {
    let v = p.variants.find((v) => v.id === q.get("variant")) || p.variants[0],
      view = "front",
      selected = v;
    const feature = editorial[p.id];
    const galleryViews = [
      ["front", "Product"],
      ["detail", "Detail"],
    ];
    if (feature.image !== v.image) galleryViews.push(["story", "In context"]);
    galleryViews.push(...additionalViews[p.id]);
    function galleryURL(n) {
      if (n === "story") return "/assets/" + feature.image + ".webp";
      if (n === "detail" && p !== hero)
        return "/assets/" + feature.detail + ".webp";
      if (n === "front" || n === "detail")
        return img(selected, n === "detail" ? "-detail" : "");
      return "/assets/" + n + ".webp";
    }
    main.innerHTML = `<div class="wrap" style="padding-top:16px;padding-bottom:16px"><small><a href="/collection">Objects</a> / ${p.name}</small></div><section class="product-grid"><div class="gallery"><div class="gallery-main"><img id="product-image" src="${img(v)}" alt="${p.name}, ${v.name} concept photograph" width="960" height="960" fetchpriority="high"><button type="button" data-gallery-open>Enlarge image</button></div><div class="gallery-tools photo-thumbs">${galleryViews.map(([id, label], index) => `<button data-view="${id}" aria-pressed="${index === 0}"><img src="${galleryURL(id).replace(".webp", "-420.webp")}" alt="" width="80" height="80" loading="lazy"><span>${label}</span></button>`).join("")}</div></div><div class="product-info"><span class="eyebrow">${p.tag} / CONCEPT</span><h1>${p.name}</h1><p class="description">${p.description}</p><p class="amount" id="p-price">${money(v.price)}</p><div><span class="label" id="p-finish">FINISH / ${v.name}</span>${swatches(p, v)}<p class="status-note" id="p-sku">${v.sku}</p></div><p class="mono" id="p-stock">${v.stock ? "Available in demo" : "Sold out in demo"}</p><div class="purchase-row"><label class="quantity-label">Qty<input id="p-qty" class="field" type="number" value="1" min="1" max="${Math.max(1, v.stock)}" inputmode="numeric" ${v.stock ? "" : "disabled"}></label><button class="btn" id="p-add" ${v.stock ? "" : "disabled"}>Add to bag <span>+</span></button><button class="btn outline save-product" data-wish="${p.id}" aria-label="Save ${p.name} to wishlist" aria-pressed="false">♡</button></div><p class="status-note">${cat.disclaimer}</p><div class="accordion"><details open><summary>Technical details</summary>${specs(p)}</details><details><summary>In the box / compatibility</summary><p>${p.name} concept. Contents and compatibility are not verified; no physical goods are shipped.</p></details><details><summary>Shipping, returns & warranty</summary><p>No orders or warranties in this demonstration. See <a class="textlink" href="/support">support</a>.</p></details></div></div></section><section class="product-story ${["drift-02", "grid-04", "line-06"].includes(p.id) ? "reverse" : ""}">${art(feature.image, feature.alt)}<div data-motion-reveal><span class="eyebrow">${p.name} / Design</span><h2>${feature.title}</h2><p>${feature.copy}</p><a class="textlink" href="${feature.href}">${feature.extra}</a></div></section><section class="section"><div class="sectionhead"><h2>Works alongside.</h2></div><div class="shelf">${products
      .filter((x) => x.id !== p.id)
      .sort(
        (a, b) =>
          Number(b.category === p.category || b.category === "Accessories") -
          Number(a.category === p.category || a.category === "Accessories"),
      )
      .slice(0, 3)
      .map((item) => card(item))
      .join(
        "",
      )}</div></section><div id="recent"></div><div class="buybar"><div><strong>${p.name}</strong><br><span id="bar-price" class="mono">${money(v.price)}</span></div><button class="btn" id="bar-add" ${v.stock ? "" : "disabled"}>Add to bag +</button></div>`;
    const pic = $("#product-image");
    const lightbox = $("#lightbox");
    const openImage = $("[data-gallery-open]");
    const large = $("#lightbox-image");
    function showLarge() {
      large.src = pic.src;
      large.alt = pic.alt;
    }
    openImage.onclick = () => {
      showLarge();
      lightbox.showModal();
    };
    $("[data-gallery-close]", lightbox).onclick = () => lightbox.close();
    lightbox.addEventListener("close", () => openImage.focus());
    function step(amount) {
      const index = galleryViews.findIndex(([id]) => id === view);
      switchView(
        galleryViews[
          (index + amount + galleryViews.length) % galleryViews.length
        ][0],
      );
    }
    $$("[data-gallery-step]", lightbox).forEach(
      (button) =>
        (button.onclick = () => step(Number(button.dataset.galleryStep))),
    );
    lightbox.onkeydown = (event) => {
      if (event.key === "ArrowLeft") step(-1);
      if (event.key === "ArrowRight") step(1);
    };
    function switchView(n) {
      view = n;
      $$("[data-view]").forEach((b) =>
        b.setAttribute("aria-pressed", b.dataset.view === n),
      );
      pic.src = galleryURL(n);
      const label = galleryViews.find(([id]) => id === n)[1];
      pic.alt =
        n === "story"
          ? feature.alt
          : `${p.name}, ${n === "front" ? selected.name : label}`;
      motion?.image(pic);
      if (lightbox.open) showLarge();
    }
    $$("[data-view]").forEach(
      (b) => (b.onclick = () => switchView(b.dataset.view)),
    );
    $$("[data-variant]", main).forEach(
      (b) =>
        (b.onclick = () => {
          selected = p.variants.find((v) => v.id === b.dataset.variant);
          $$("[data-variant]", main).forEach((x) =>
            x.setAttribute("aria-pressed", x === b),
          );
          $("#p-price").textContent = $("#bar-price").textContent = money(
            selected.price,
          );
          $("#p-finish").textContent = "FINISH / " + selected.name;
          $("#p-sku").textContent = selected.sku;
          $("#p-stock").textContent = selected.stock
            ? "Available in demo"
            : "Sold out in demo";
          $("#p-add").disabled = $("#bar-add").disabled = !selected.stock;
          $("#p-qty").max = Math.max(1, selected.stock);
          $("#p-qty").disabled = !selected.stock;
          $("#p-qty").value = Math.max(
            1,
            Math.min(selected.stock, Number($("#p-qty").value) || 1),
          );
          pic.alt = `${p.name}, ${selected.name} concept photograph`;
          $$(".photo-thumbs button").forEach(
            (b) =>
              (b.querySelector("img").src = galleryURL(b.dataset.view).replace(
                ".webp",
                "-420.webp",
              )),
          );
          history.replaceState(null, "", link(p, selected));
          switchView("front");
        }),
    );
    $("#p-add").onclick = $("#bar-add").onclick = () => {
      let n = Number($("#p-qty").value);
      if (!Number.isInteger(n) || n < 1 || n > selected.stock) {
        toast("Choose an available quantity");
        return;
      }
      add([{ p: p.id, v: selected.id, qty: n, add: true }]);
    };
    if ("IntersectionObserver" in window) {
      let bar = $(".buybar");
      new IntersectionObserver((es) =>
        bar.classList.toggle(
          "show",
          !es[0].isIntersecting && es[0].boundingClientRect.top < 0,
        ),
      ).observe($("#p-add"));
    }
    let recent = safeStore.get("formant-recent");
    if (!Array.isArray(recent)) recent = [];
    let rp = recent
      .map((id) => products.find((p) => p.id === id))
      .filter((x) => x && x.id !== p.id)
      .slice(0, 3);
    if (rp.length)
      $("#recent").innerHTML =
        `<section class="section"><h2 style="font-size:48px;margin-bottom:25px">Recently viewed.</h2><div class="shelf">${rp.map((item) => card(item)).join("")}</div></section>`;
    safeStore.set(
      "formant-recent",
      [p.id, ...recent.filter((x) => x !== p.id)].slice(0, 6),
    );
  }
  function config() {
    const preset =
      systems.find((system) => system.id === q.get("system")) || systems[0];
    const explicit = q.has("items");
    let chosen = new Map();
    const replaceItems = (entries) => {
      chosen = new Map(
        entries.filter(([id, finish]) =>
          products.some(
            (p) => p.id === id && p.variants.some((v) => v.id === finish),
          ),
        ),
      );
    };
    const available = (p) => p.variants.find((v) => v.stock) || p.variants[0];
    const defaults = preset.items
      .slice(preset === systems[0] && !q.has("system") ? 1 : 0)
      .map((id) => products.find((p) => p.id === id));
    if (explicit) {
      replaceItems(
        (q.get("items") || "").split(",").map((line) => line.split(":")),
      );
    } else if (q.has("variant") || q.has("extras") || !q.has("system")) {
      const finish =
        hero.variants.find((v) => v.id === q.get("variant")) || available(hero);
      const accessories = (q.get("extras") || "").split(",").filter(Boolean);
      replaceItems([
        [hero.id, finish.id],
        ...products
          .filter(
            (p) => accessories.includes(p.id) && p.category === "Accessories",
          )
          .map((p) => [p.id, available(p).id]),
      ]);
    } else {
      replaceItems(defaults.map((p) => [p.id, available(p).id]));
    }

    main.innerHTML =
      head(
        "FORMANT Studio",
        "Build your setup.",
        "Choose a system, then select the objects and finishes that fit.",
      ) +
      `<section class="config-grid"><div class="config-visual"><div class="config-selected"></div></div><div class="config-panel">
      <nav class="studio-presets" aria-label="Studio systems">${systems.map((system) => `<a href="/configure?system=${system.id}" ${system === preset ? 'aria-current="page"' : ""}>${system.name}</a>`).join("")}</nav>
      <div class="config-step"><h2>Choose objects</h2>${products.map((p) => `<div class="config-piece"><label><input type="checkbox" data-piece="${p.id}"><span>${p.name}</span><span data-piece-price="${p.id}"></span></label>${p === hero ? `<div class="config-finishes">${p.variants.map((v) => `<label class="option"><input type="radio" name="finish" value="${v.id}"><span>${v.name}${v.stock ? "" : " · Sold out"}</span><span>${money(v.price)}</span></label>`).join("")}</div>` : p.variants.length > 1 ? `<label>Finish<select class="field" data-finish-of="${p.id}">${p.variants.map((v) => `<option value="${v.id}">${v.name}${v.stock ? "" : " · Sold out"}</option>`).join("")}</select></label>` : ""}</div>`).join("")}</div>
      <div class="config-step"><span class="mono">Configuration total</span><div class="config-total" id="total" role="status"></div><p id="config-state" class="status-note"></p><button id="config-add" class="btn">Add configuration to bag</button><button id="share" class="btn outline">Copy configuration link</button><input id="share-url" class="field" aria-label="Shareable URL" readonly hidden><button id="save" class="btn outline">Save on this device</button><button id="restore" class="btn outline">Restore saved setup</button></div></div></section>`;

    function selected() {
      return products
        .filter((p) => chosen.has(p.id))
        .map((p) => ({
          p,
          v: p.variants.find((v) => v.id === chosen.get(p.id)),
        }));
    }
    function update(animate) {
      const lines = selected();
      const grid = $(".config-selected");
      const render = () => {
        grid.innerHTML =
          lines
            .map(
              ({ p, v }) =>
                `<div class="config-tile" data-flip-id="${p.id}">${art(v.image, p.name + " in " + v.name)}<span>${p.name} · ${v.name} · ${money(v.price)}</span></div>`,
            )
            .join("") ||
          '<p class="empty">Choose an object to start your setup.</p>';
      };
      if (animate && motion) motion.layout(grid, render);
      else render();
      $("#total").textContent = money(
        lines.reduce((total, { v }) => total + v.price, 0),
      );
      const allAvailable = lines.length && lines.every(({ v }) => v.stock);
      $("#config-add").disabled = !allAvailable;
      $("#config-state").textContent = allAvailable
        ? "All selected objects shown as available"
        : lines.length
          ? "A selected finish is sold out"
          : "Select at least one object";
      const params = new URLSearchParams({
        system: preset.id,
        items: [...chosen].map((entry) => entry.join(":")).join(","),
      });
      history.replaceState(null, "", "/configure?" + params);
      $("#share-url").value = location.href;
      for (const p of products) {
        const v =
          p.variants.find((v) => v.id === chosen.get(p.id)) || available(p);
        $(`[data-piece="${p.id}"]`).checked = chosen.has(p.id);
        $(`[data-piece-price="${p.id}"]`).textContent = money(v.price);
        const select = $(`[data-finish-of="${p.id}"]`);
        if (select) select.value = v.id;
      }
      $$("[name=finish]").forEach(
        (input) => (input.checked = input.value === chosen.get(hero.id)),
      );
    }
    main.addEventListener("change", ({ target }) => {
      const id = target.dataset.piece;
      if (id) {
        if (target.checked)
          chosen.set(id, available(products.find((p) => p.id === id)).id);
        else chosen.delete(id);
      } else if (target.name === "finish") chosen.set(hero.id, target.value);
      else if (target.dataset.finishOf)
        chosen.set(target.dataset.finishOf, target.value);
      else return;
      update(true);
    });
    $("#config-add").onclick = () =>
      add(
        selected().map(({ p, v }) => ({ p: p.id, v: v.id, qty: 1, add: true })),
      );
    $("#share").onclick = async () => {
      const input = $("#share-url");
      try {
        await navigator.clipboard.writeText(location.href);
        toast("Configuration link copied");
      } catch {
        input.hidden = false;
        input.select();
        toast("Select and copy the configuration link");
      }
    };
    $("#save").onclick = () => {
      safeStore.set("formant-config-v3", [...chosen]);
      toast("Configuration saved on this device");
    };
    $("#restore").onclick = () => {
      const saved = safeStore.get("formant-config-v3");
      if (Array.isArray(saved)) {
        replaceItems(
          saved.filter((entry) => Array.isArray(entry) && entry.length === 2),
        );
      } else {
        const old = safeStore.get("formant-config");
        if (!old || !Array.isArray(old.extras))
          return toast("No saved configuration");
        replaceItems([
          [hero.id, old.variant],
          ...products
            .filter(
              (p) => old.extras.includes(p.id) && p.category === "Accessories",
            )
            .map((p) => [p.id, available(p).id]),
        ]);
      }
      update(true);
      toast("Configuration restored");
    };
    update(false);
  }
  function wishlist() {
    main.innerHTML =
      head(
        "YOUR INDEX",
        "Saved objects.",
        "Objects you have saved in this demonstration.",
      ) +
      `<section class="section">${
        wish.length
          ? `<div class="shelf">${products
              .filter((p) => wish.includes(p.id))
              .map((item) => card(item))
              .join("")}</div>`
          : '<p class="empty">Nothing saved yet.</p><a class="btn" href="/collection">Explore collection ↗</a>'
      }</section>`;
    updateWish();
  }
  const info = {
    about: [
      "Studio.",
      "FORMANT is a fictional design concept, not an operating hardware company.",
      "Objects in frequency.",
      "An exploration of tactile materials, industrial geometry and a more considered relationship with technology. The product images are generated design concepts, not photographs of commercially available hardware.",
    ],
    support: ["Support.", "Information about the concept and demonstration."],
    account: [
      "Account.",
      "No live customer accounts exist in this demonstration.",
      "Your local session",
      "Your bag and wishlist stay in this browser for up to seven days. A live Shopify store can offer native customer accounts.",
    ],
    shipping: [
      "Shipping.",
      "No shipping service is offered.",
      "Demo only",
      "No real goods are available; merchant shipping rates and regions must be configured separately.",
    ],
    returns: [
      "Returns.",
      "No physical orders or returns are processed.",
      "Demo only",
      "A real merchant must define its return and warranty policy.",
    ],
    privacy: [
      "Privacy.",
      "This is a fictional commerce demonstration.",
      "Session data",
      "The demo keeps your bag and wishlist in browser cookies. Saved configurations and recent products stay in local storage. Demo forms are discarded after validation.",
    ],
  };
  function pageInfo(k) {
    if (k === "faq") {
      main.innerHTML =
        head(
          "Support",
          "Frequently asked questions.",
          "How the FORMANT preview and catalog work.",
        ) + `<section class="section info-copy">${faq}</section>`;
      return;
    }
    if (k === "about") {
      main.innerHTML = `${head("FORMANT Studio", "Technology, considered.", "A fictional industrial design studio for the desk, the room and the hours between.")}${art("interior", "Quiet sunlight across an architectural stone worktop", "article-photo", true)}<section class="section article-body"><h2>Objects in frequency.</h2><p>We imagined six everyday objects as part of the same room. Across listening, typing and carrying, three things stay consistent: a clear outline, a finish chosen to be lived with, and a control with a visible purpose.</p><nav class="support-links" aria-label="About FORMANT"><a href="/design-philosophy">Design philosophy</a><a href="/materials">Materials and design</a><a href="/campaign">Campaign gallery</a></nav></section>`;
      return;
    }
    let a = info[k] || support[k];
    main.innerHTML =
      head("INFORMATION / " + k.toUpperCase(), a[0], a[1]) +
      `<section class="section info-copy">${
        k === "support"
          ? `<nav class="support-links" aria-label="Support topics">${[
              ["Frequently asked questions", "faq"],
              ["Shipping", "shipping"],
              ["Returns", "returns"],
              ["Warranty", "warranty"],
              ["Compatibility", "compatibility"],
              ["Ring sizing", "ring-sizing"],
              ["Product care", "product-care"],
              ["Order tracking", "order-tracking"],
            ]
              .map(([name, route]) => `<a href="/${route}">${name}</a>`)
              .join("")}</nav>` +
            faq +
            `<a class="btn" href="/contact">Contact studio ↗</a>`
          : `<h2>${a[2]}</h2><p>${a[3]}</p>`
      }</section>`;
  }
  function journal(slug) {
    const article = articles[slug];
    if (!article) {
      main.innerHTML =
        head(
          "FORMANT Journal",
          "Notes on living with objects.",
          "Observations on sound, work and the objects we touch.",
        ) +
        `<section class="section"><div class="environment-grid">${journalCards()}</div></section>`;
      return;
    }
    main.innerHTML = `<article><div class="wrap" style="padding-block:14px"><a href="/journal">Journal</a> / ${article.title}</div>${head("FORMANT Journal", article.title, article.summary)}${art(article.image, article.alt, "article-photo", true)}<div class="section article-body">${article.body.map(([title, paragraph]) => `<h2>${title}</h2><p>${paragraph}</p>`).join("")}<a class="textlink" href="/journal">Back to the journal</a></div></article>`;
  }
  function campaignGallery() {
    main.innerHTML =
      head(
        "FORMANT campaign",
        "Objects in frequency.",
        "Photography studies in material, light and everyday use.",
      ) +
      `<section class="section"><div class="environment-grid">${[...campaigns, { image: "campaign-orbit", alt: "Brushed ring on slate", name: "Orbit / 03", product: "orbit-03" }, { image: "field-evening", alt: "Carbon Field speaker in late light", name: "Field after dark", product: "field-01" }, { image: "field-finishes", alt: "Carbon, Mineral and Signal speaker finishes", name: "Three finishes", product: "field-01" }].map((c) => `<article><a href="/product/${c.product}">${art(c.image, c.alt)}<h3>${c.name}</h3></a></article>`).join("")}</div></section>`;
  }
  function systemsPage() {
    main.innerHTML =
      head(
        "Curated systems",
        "Objects that work together.",
        "Start with the way you listen, work or move.",
      ) +
      `<section class="section"><div class="environment-grid">${systems.map((system) => `<article><a href="/configure?system=${system.id}">${art(system.image, system.name)}<h3>${system.name}</h3></a><p>${system.copy}</p></article>`).join("")}</div></section>`;
  }
  function bagPage() {
    main.innerHTML =
      head(
        "Shopping bag",
        "Your bag.",
        "Try the shopping flow with the FORMANT concept catalog.",
      ) + '<section class="section info-copy" id="full-bag"></section>';
    bag($("#full-bag"));
  }
  function contact() {
    main.innerHTML =
      head(
        "STUDIO / CONTACT",
        "Say hello.",
        "Demo form only. No message is sent.",
      ) +
      `<section class="section"><form class="form" data-form="contact"><label>Name<input name="name" required maxlength="100"></label><label>Email<input name="email" type="email" required></label><label>Message<textarea name="message" required maxlength="1500"></textarea></label><button class="btn">Submit demo message ↗</button></form></section>`;
  }
  function checkout() {
    main.innerHTML =
      head(
        "SIMULATION / CHECKOUT",
        "Review your bag.",
        "No payment, order or personal data is collected.",
      ) +
      `<section class="section info-copy">${cart.length ? cart.map((x) => `<div class="price-line"><strong>${x.name} / ${x.variant} × ${x.qty}</strong><span>${money(x.qty * x.price)}</span></div>`).join("") + `<div class="price-line"><strong>Demo total</strong><strong>${money(cart.reduce((s, x) => s + x.qty * x.price, 0))}</strong></div><button id="simulate" class="btn">Simulate checkout ↗</button><p id="checkout-result" role="status"></p>` : '<p>Bag is empty.</p><a class="btn" href="/collection">Explore objects ↗</a>'}</section>`;
    if ($("#simulate"))
      $("#simulate").onclick = async () => {
        try {
          $("#checkout-result").textContent = (
            await api("checkout", {})
          ).message;
        } catch (e) {
          toast(e.message);
        }
      };
  }
  function quick(p, finish) {
    open("quick");
    const initial =
      p.variants.find((v) => v.id === finish && v.stock) ||
      p.variants.find((v) => v.stock) ||
      p.variants[0];
    $("#drawer-title").textContent = p.name;
    body.innerHTML = `<img id="quick-photo" src="${img(initial)}" alt="${p.name} concept" style="background:#d6d8d0;width:100%"><p>${p.description}</p><div class="config-step"><label for="quickvariant" class="label">Choose finish</label><select class="field" id="quickvariant" style="width:100%">${p.variants.map((v) => `<option value="${v.id}" ${v.stock ? "" : "disabled"} ${v === initial ? "selected" : ""}>${v.name} · ${money(v.price)}${v.stock ? "" : " — sold out"}</option>`).join("")}</select><button class="btn" id="quickadd" ${p.variants.some((v) => v.stock) ? "" : "disabled"}>Add to bag +</button><a href="${link(p)}" class="btn outline">Full details ↗</a></div>`;
    $("#quickvariant").onchange = ({ target }) => {
      const selected = p.variants.find((v) => v.id === target.value);
      $("#quick-photo").src = img(selected);
      motion?.image($("#quick-photo"));
    };
    $("#quickadd").onclick = () =>
      add([{ p: p.id, v: $("#quickvariant").value, qty: 1, add: true }]);
  }
  try {
    [cat, { items: cart }] = await Promise.all([api("catalog"), api("cart")]);
    products = cat.products;
    hero = products[0];
    wish = (await api("wishlist")).ids;
    let path = location.pathname;
    footer();
    if (path === "/") home();
    else if (path === "/collections/systems") systemsPage();
    else if (
      path === "/collection" ||
      (path.startsWith("/collections/") &&
        Object.keys(categories).some(
          (name) => path === "/collections/" + name.toLowerCase(),
        ))
    )
      collection();
    else if (path === "/search") collection(true);
    else if (path === "/cart") bagPage();
    else if (path === "/campaign") campaignGallery();
    else if (
      path === "/journal" ||
      (Object.hasOwn(articles, path.slice(9)) && path.startsWith("/journal/"))
    )
      journal(path.slice(9));
    else if (path === "/configure") config();
    else if (path === "/wishlist") wishlist();
    else if (path === "/contact") contact();
    else if (path === "/checkout") checkout();
    else if (
      path.startsWith("/product/") &&
      products.some((p) => p.id === path.split("/").pop())
    )
      product(products.find((p) => p.id === path.split("/").pop()));
    else if (
      path === "/faq" ||
      Object.hasOwn(info, path.slice(1)) ||
      Object.hasOwn(support, path.slice(1))
    )
      pageInfo(path.slice(1));
    else
      main.innerHTML =
        head(
          "ERROR / 404",
          "Off frequency.",
          "The object or page could not be found.",
        ) +
        `<section class="section"><a class="btn" href="/">Return home ↗</a></section>`;
    updateCart();
    updateWish();
    motion?.mount(document);
    main.dataset.ready = "true";
    if (location.hash === "#finishes")
      requestAnimationFrame(() => $("#finishes")?.scrollIntoView());
    document.addEventListener("click", async (e) => {
      let b = e.target.closest("button");
      if (!b) return;
      if (b.hasAttribute("data-angle-toggle")) {
        const open = b.getAttribute("aria-pressed") !== "true";
        b.setAttribute("aria-pressed", String(open));
        b.closest("[data-angle-card]").dataset.angle = String(open);
      }
      if (b.dataset.open) open(b.dataset.open);
      if (b.hasAttribute("data-close")) drawer.close();
      if (b.dataset.quick)
        quick(
          products.find((p) => p.id === b.dataset.quick),
          b.dataset.finish,
        );
      if (b.dataset.wish) {
        try {
          wish = (await api("wishlist", { id: b.dataset.wish })).ids;
          location.pathname === "/wishlist" ? wishlist() : updateWish();
          toast(
            wish.includes(b.dataset.wish)
              ? "Saved to wishlist"
              : "Removed from wishlist",
          );
        } catch (e) {
          toast(e.message);
        }
      }
      if (b.dataset.cart && !cartBusy) {
        cartBusy = true;
        const [p, v, qty] = b.dataset.cart.split(":");
        const parent = b.closest("#full-bag") || body;
        const index = $$("[data-cart]", parent).indexOf(b);
        try {
          cart = (await api("cart", { p, v, qty: Number(qty) })).items;
          const hadFocus = document.activeElement === b;
          updateCart();
          if (hadFocus) {
            const next = $$("[data-cart]", parent);
            (next[Math.min(index, next.length - 1)] || $("a", parent))?.focus();
          }
        } catch (e) {
          toast(e.message);
        } finally {
          cartBusy = false;
        }
      }
    });
    drawer.addEventListener("close", () => {
      if (drawer.open) return;
      mode = null;
      delete drawer.dataset.mode;
      lastFocus?.focus();
    });
    drawer.addEventListener("click", (e) => {
      if (e.target === drawer) {
        let r = drawer.getBoundingClientRect();
        if (
          e.clientX < r.left ||
          e.clientX > r.right ||
          e.clientY < r.top ||
          e.clientY > r.bottom
        )
          drawer.close();
      }
    });
    document.addEventListener("submit", async (e) => {
      let f = e.target;
      if (!f.dataset.form) return;
      e.preventDefault();
      try {
        toast(
          (await api(f.dataset.form, Object.fromEntries(new FormData(f))))
            .message,
        );
        f.reset();
      } catch (e) {
        toast(e.message);
      }
    });
  } catch (e) {
    main.innerHTML =
      '<section class="section"><h1>Unable to load.</h1><p>Check the demo server and reload this page.</p></section>';
    console.error(e);
  }
})();
