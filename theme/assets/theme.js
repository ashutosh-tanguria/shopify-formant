"use strict";
(() => {
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [
    ...root.querySelectorAll(selector),
  ];
  const motion = window.FormantMotion;
  const rootPath = document.body.dataset.root.replace(/\/?$/, "/");
  const cartUrl = document.body.dataset.cartUrl;
  const cartDialog = $("[data-native-cart]");
  const searchDialog = $("[data-native-search]");
  const scopes = new WeakMap();
  const wishesKey = "formant-shop-saved";
  const fallBack = document.body.dataset.cartFailed;
  let cartBusy = false;
  let searchRequest;
  let searchTimer;

  function read(key, fallback) {
    try {
      return JSON.parse(localStorage.getItem(key)) ?? fallback;
    } catch {
      return fallback;
    }
  }
  function write(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      return false;
    }
    return true;
  }
  function open(dialog) {
    if (!dialog.open) dialog.showModal();
    motion?.panel(dialog.firstElementChild);
  }
  function displayImage(container, url, alt) {
    const image = $("img", container);
    if (!image || !url) return;
    image.removeAttribute("srcset");
    image.src = url;
    if (alt) image.alt = alt;
    motion?.image(image);
  }
  function setVariant(product) {
    const select = $("[data-variant-select]", product);
    const option = select.selectedOptions[0];
    $("[data-price]", product).textContent = option.dataset.price;
    $("[data-bar-price]", product).textContent = option.dataset.price;
    $("[data-stock-label]", product).textContent =
      option.dataset.stock === "true"
        ? product.dataset.available
        : product.dataset.soldOut;
    $$("[data-add]", product).forEach((button) => {
      button.disabled = option.dataset.stock !== "true";
    });
    const sku = $("[data-native-sku]", product);
    if (sku) sku.textContent = option.dataset.sku;
    displayImage(
      $("[data-media]", product),
      option.dataset.image,
      option.dataset.alt,
    );
    const url = new URL(location.href);
    url.searchParams.set("variant", option.value);
    history.replaceState(null, "", url);
  }

  function setFinish(select, syncUrl) {
    const panel = select.closest("[data-finish-panel]");
    const option = select.selectedOptions[0];
    const available = option.dataset.available === "true";
    $("[data-finish-price]", panel).textContent = option.dataset.price;
    $("[data-finish-stock]", panel).textContent = available
      ? panel.dataset.available
      : panel.dataset.soldOut;
    $("[data-finish-add]", panel).disabled = !available;
    $("[data-finish-link]", panel).href = option.dataset.url;
    displayImage(
      $("[data-finish-photo]", panel),
      option.dataset.image,
      option.dataset.alt,
    );
    if (syncUrl) {
      const url = new URL(location.href);
      url.searchParams.set("finish", option.value);
      history.replaceState(null, "", url);
    }
  }

  const campaignDecks = new WeakMap();
  function mountCampaign(campaign, signal) {
    const scenes = $$("[data-native-scene]", campaign);
    let revision = 0;
    const deck = window.FormantCampaign.mount(
      campaign,
      (index, previous) => {
        const version = ++revision;
        const next = scenes[index];
        const previousFrame = $(".campaign-frame", scenes[previous]);
        const previousImage = $("img", previousFrame);
        const old = $(".is-outgoing", campaign);
        const outgoing =
          previousImage.complete && previousImage.naturalWidth
            ? previousFrame.cloneNode(true)
            : old;
        if (outgoing) {
          outgoing.classList.add("is-outgoing");
          outgoing.setAttribute("aria-hidden", "true");
          campaign.append(outgoing);
        }
        if (old !== outgoing) old?.remove();
        scenes.forEach((scene, i) => {
          scene.hidden = i !== index;
        });
        const frame = $(".campaign-frame", next);
        const image = $("img", frame);
        frame.classList.add("is-arriving");
        image.loading = "eager";
        const settled = () => {
          if (signal.aborted || revision !== version) return;
          motion?.campaign(frame, $(".campaign-copy", next));
          frame.classList.remove("is-arriving");
          if (outgoing)
            setTimeout(() => {
              if (revision === version) outgoing.remove();
            }, 900);
        };
        image.decode().then(settled, settled);
      },
      signal,
    );
    if (deck) campaignDecks.set(campaign, deck);
  }
  function sectionContent(html, query) {
    return $(query, new DOMParser().parseFromString(html, "text/html"));
  }
  async function refreshBag(html) {
    if (!html) {
      const response = await fetch(
        cartUrl +
          "?section_id=" +
          encodeURIComponent(cartDialog.dataset.sectionId),
      );
      if (!response.ok) throw Error(fallBack);
      html = await response.text();
    }
    const current = $("[data-native-cart-content]", cartDialog);
    const fresh = sectionContent(html, "[data-native-cart-content]");
    if (!fresh) throw Error(fallBack);
    const buttons = $$("[data-native-line]", current);
    const focused = buttons.indexOf(document.activeElement);
    current.replaceWith(fresh);
    $$("[data-live-count]").forEach((node) => {
      node.textContent = fresh.dataset.count;
    });
    if (focused >= 0) {
      const next = $$("[data-native-line]", fresh);
      (next[Math.min(focused, next.length - 1)] || $("a", fresh))?.focus();
    }
  }

  async function cartCall(endpoint, data, status) {
    if (cartBusy) return false;
    cartBusy = true;
    status.textContent = "";
    const sectionId = cartDialog.dataset.sectionId;
    try {
      const response = await fetch(rootPath + "cart/" + endpoint + ".js", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          ...data,
          sections: [sectionId],
          sections_url: cartUrl,
        }),
      });
      const result = await response.json();
      if (!response.ok)
        throw Error(result.description || result.message || fallBack);
      try {
        await refreshBag(result.sections?.[sectionId]);
      } catch {
        status.textContent = "Bag updated. Open the full bag to review it.";
        location.assign(cartUrl);
        return true;
      }
      const quick = status.closest("[data-native-quick-dialog]");
      if (quick?.open) quick.close();
      open(cartDialog);
      return true;
    } catch (error) {
      status.textContent = error.message || fallBack;
      return false;
    } finally {
      cartBusy = false;
    }
  }

  function updateSavedButtons() {
    const saved = read(wishesKey, []);
    $$("[data-wishlist-toggle]").forEach((button) => {
      const active =
        Array.isArray(saved) &&
        saved.some((item) => item.handle === button.dataset.wishlistToggle);
      button.setAttribute("aria-pressed", active);
      button.dataset.saved = active;
      button.textContent = active ? "♥" : "♡";
    });
  }
  function wishlistPage() {
    const page = $("[data-wishlist-page]");
    if (!page) return;
    const saved = read(wishesKey, []);
    const grid = $("[data-wishlist-items]", page);
    grid.replaceChildren();
    $("[data-wishlist-status]", page).textContent =
      Array.isArray(saved) && saved.length ? "" : page.dataset.empty;
    for (const item of Array.isArray(saved) ? saved : []) {
      if (!/^[a-z0-9-]+$/.test(item?.handle)) continue;
      const card = document.createElement("article");
      card.className = "card";
      const link = document.createElement("a");
      link.href = rootPath + "products/" + item.handle;
      link.textContent = item.title;
      const button = document.createElement("button");
      button.type = "button";
      button.className = "btn outline";
      button.textContent = "Remove";
      button.onclick = () => {
        write(
          wishesKey,
          saved.filter((entry) => entry.handle !== item.handle),
        );
        wishlistPage();
        updateSavedButtons();
        ($("button", grid) || $("a.btn", page))?.focus();
      };
      card.append(link, button);
      grid.append(card);
    }
  }

  function config(configurator, signal) {
    const choices = $$("[data-config-product]", configurator);
    const status = $("[data-config-status]", configurator);
    const total = $("[data-config-total]", configurator);
    const add = $("[data-config-add]", configurator);
    const share = $("[data-config-share]", configurator);
    const preview = $("[data-config-preview]", configurator);
    const storageKey = "formant-shop-studio-" + location.pathname;
    const selected = () =>
      choices
        .filter((piece) => $("input", piece).checked)
        .map((piece) => $("select", piece).selectedOptions[0]);
    function update(animate = false) {
      const items = selected();
      const currency = configurator.dataset.currency;
      const amount = items.reduce(
        (sum, item) => sum + Number(item.dataset.price),
        0,
      );
      total.textContent = new Intl.NumberFormat(document.documentElement.lang, {
        style: "currency",
        currency,
      }).format(amount / 100);
      add.disabled =
        !items.length ||
        items.some((item) => item.dataset.available !== "true");
      const render = () => {
        preview.replaceChildren();
        for (const item of items) {
          const tile = document.createElement("div");
          tile.className = "config-tile";
          tile.dataset.flipId = item.dataset.product;
          const label = document.createElement("span");
          label.textContent = item.dataset.label;
          if (item.dataset.image) {
            const img = document.createElement("img");
            img.src = item.dataset.image;
            img.alt = item.dataset.label;
            img.width = 500;
            img.height = 500;
            tile.append(img);
          }
          tile.append(label);
          preview.append(tile);
        }
      };
      if (animate && motion) motion.layout(preview, render);
      else render();
      const url = new URL(location.href);
      url.searchParams.set("items", items.map((item) => item.value).join(","));
      share.value = url.href;
      history.replaceState(null, "", url);
    }
    function restore(ids) {
      choices.forEach((piece) => {
        const select = $("select", piece);
        const variant = [...select.options].find((option) =>
          ids.includes(option.value),
        );
        $("input", piece).checked = Boolean(variant);
        if (variant) select.value = variant.value;
      });
    }
    const ids = new URLSearchParams(location.search).get("items");
    if (ids !== null) restore(ids.split(","));
    configurator.addEventListener(
      "change",
      ({ target }) => {
        if (target.tagName === "SELECT")
          $("input", target.closest("[data-config-product]")).checked = true;
        update(true);
      },
      { signal },
    );
    add.addEventListener(
      "click",
      () => {
        cartCall(
          "add",
          {
            items: selected().map((option) => ({
              id: Number(option.value),
              quantity: 1,
            })),
          },
          status,
        );
      },
      { signal },
    );
    $("[data-save-config]", configurator).addEventListener(
      "click",
      () => {
        status.textContent = write(
          storageKey,
          selected().map((item) => item.value),
        )
          ? "Configuration saved on this device."
          : "Device storage is unavailable.";
      },
      { signal },
    );
    $("[data-restore-config]", configurator).addEventListener(
      "click",
      () => {
        const saved = read(storageKey, null);
        if (!Array.isArray(saved)) {
          status.textContent = "No saved configuration.";
          return;
        }
        restore(saved);
        update(true);
        status.textContent = "Configuration restored.";
      },
      { signal },
    );
    $("[data-copy-config]", configurator).addEventListener(
      "click",
      async () => {
        try {
          await navigator.clipboard.writeText(share.value);
          status.textContent = "Configuration link copied.";
        } catch {
          share.hidden = false;
          share.select();
        }
      },
      { signal },
    );
    update();
  }

  function mount(section) {
    scopes.get(section)?.abort();
    const controller = new AbortController();
    scopes.set(section, controller);
    const { signal } = controller;
    motion?.mount(section);
    for (const campaign of $$("[data-native-campaign]", section))
      mountCampaign(campaign, signal);
    for (const configurator of $$("[data-shop-config]", section))
      config(configurator, signal);
    for (const product of $$("[data-product]", section)) {
      if (!window.IntersectionObserver) break;
      const bar = $("[data-native-buybar]", product);
      const mainButton = $("[data-add]", product);
      const observer = new IntersectionObserver(([entry]) => {
        const visible =
          !entry.isIntersecting && entry.boundingClientRect.top < 0;
        bar.hidden = !visible;
        bar.classList.toggle("show", visible);
      });
      observer.observe(mainButton);
      signal.addEventListener("abort", () => observer.disconnect(), {
        once: true,
      });
    }
    for (const menu of $$("[data-native-menu]", section))
      menu.addEventListener(
        "toggle",
        () => {
          if (menu.open) motion?.panel(menu.querySelector("summary + div"));
        },
        { signal },
      );
    for (const announcement of $$("[data-announcement]", section))
      announcement.hidden =
        read("formant-announce-" + announcement.dataset.announcement, "") ===
        announcement.textContent.trim();
    for (const select of $$("[data-finish-select]", section)) {
      const finish = new URLSearchParams(location.search).get("finish");
      if ([...select.options].some((option) => option.value === finish)) {
        select.value = finish;
        setFinish(select, false);
      }
    }
    updateSavedButtons();
    if ($("[data-wishlist-page]", section)) wishlistPage();
  }

  $$(".shopify-section").forEach(mount);
  document.addEventListener("shopify:section:load", ({ target }) =>
    mount(target),
  );
  document.addEventListener("shopify:section:unload", ({ target }) => {
    scopes.get(target)?.abort();
    scopes.delete(target);
    motion?.unmount(target);
  });
  document.addEventListener("shopify:block:select", ({ target }) => {
    const campaign = target.closest("[data-native-campaign]");
    const index = campaign
      ? $$("[data-native-scene]", campaign).indexOf(target)
      : -1;
    if (index >= 0) campaignDecks.get(campaign)?.show(index);
  });

  document.addEventListener("change", ({ target }) => {
    if (target.matches("[data-variant-select]"))
      setVariant(target.closest("[data-product]"));
    if (target.matches("[data-finish-select]")) setFinish(target, true);
  });
  document.addEventListener("submit", (event) => {
    const form = event.target;
    if (
      !form.matches("[data-native-add-form]") ||
      !cartDialog ||
      event.submitter?.name !== "add"
    )
      return;
    event.preventDefault();
    const values = new FormData(form);
    const status = $(
      "[data-product-status]",
      form.closest("[data-product]") || form,
    );
    cartCall(
      "add",
      {
        items: [
          {
            id: Number(values.get("id")),
            quantity: Number(values.get("quantity") || 1),
          },
        ],
      },
      status,
    );
  });
  document.addEventListener("click", (event) => {
    const trigger = event.target.closest("button, a");
    if (!trigger) return;
    if (trigger.matches("[data-open-native-search]") && searchDialog) {
      event.preventDefault();
      open(searchDialog);
      $("input", searchDialog).focus();
    }
    if (trigger.matches("[data-open-native-bag]") && cartDialog) {
      event.preventDefault();
      open(cartDialog);
      if (!cartBusy)
        refreshBag().catch(() => {
          $("[data-cart-status]", cartDialog).textContent = fallBack;
        });
    }
    if (trigger.matches("[data-native-buybar-add]"))
      $("[data-add]", trigger.closest("[data-product]")).click();
    if (trigger.matches("[data-native-quick]"))
      open($("[data-native-quick-dialog]", trigger.closest(".card")));
    if (trigger.matches("[data-native-close]"))
      trigger.closest("dialog").close();
    if (trigger.matches("[data-angle-toggle]")) {
      const open = trigger.getAttribute("aria-pressed") !== "true";
      trigger.setAttribute("aria-pressed", String(open));
      trigger.closest("[data-angle-card]").dataset.angle = String(open);
    }
    if (trigger.matches("[data-dismiss-announcement]")) {
      const bar = trigger.closest("[data-announcement]");
      write(
        "formant-announce-" + bar.dataset.announcement,
        bar.textContent.trim(),
      );
      bar.hidden = true;
    }
    if (trigger.matches("[data-native-line]"))
      cartCall(
        "change",
        {
          id: trigger.dataset.nativeLine,
          quantity: Number(trigger.dataset.nativeQuantity),
        },
        $("[data-cart-status]", cartDialog),
      );
    if (trigger.matches("[data-image]") && trigger.closest("[data-product]"))
      displayImage(
        $("[data-media]", trigger.closest("[data-product]")),
        trigger.dataset.image,
        trigger.dataset.alt,
      );
    if (trigger.matches("[data-native-enlarge]")) {
      const product = trigger.closest("[data-product]");
      const dialog = $("[data-native-gallery]", product);
      const image = $("[data-media] img", product);
      if (image) {
        displayImage(dialog, image.currentSrc || image.src, image.alt);
        open(dialog);
      }
    }
    if (trigger.matches("[data-wishlist-toggle]")) {
      const entry = {
        handle: trigger.dataset.wishlistToggle,
        title: trigger.dataset.title,
      };
      const existing = read(wishesKey, []);
      const saved = Array.isArray(existing) ? existing : [];
      write(
        wishesKey,
        saved.some((item) => item.handle === entry.handle)
          ? saved.filter((item) => item.handle !== entry.handle)
          : [...saved, entry],
      );
      updateSavedButtons();
      wishlistPage();
    }
    for (const menu of $$("[data-native-menu][open]"))
      if (!menu.contains(trigger)) menu.open = false;
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      for (const menu of $$("[data-native-menu][open]")) {
        menu.open = false;
        $("summary", menu)?.focus();
      }
    }
  });
  searchDialog?.addEventListener("input", (event) => {
    clearTimeout(searchTimer);
    searchRequest?.abort();
    const output = $("[data-live-search]", searchDialog);
    const term = event.target.value.trim();
    if (!term) {
      output.replaceChildren();
      return;
    }
    const url = new URL(document.body.dataset.predictiveUrl, location.origin);
    url.search = new URLSearchParams({
      q: term,
      section_id: searchDialog.dataset.sectionId,
      "resources[type]": "product,collection,article",
    });
    searchRequest = new AbortController();
    const { signal } = searchRequest;
    searchTimer = setTimeout(async () => {
      try {
        const response = await fetch(url, { signal });
        if (!response.ok) throw Error();
        const section = sectionContent(
          await response.text(),
          "[data-predictive-results]",
        );
        if (!signal.aborted)
          output.replaceChildren(...(section?.childNodes || []));
      } catch {
        if (!signal.aborted)
          output.textContent =
            "Suggestions are unavailable. Submit your search to see results.";
      }
    }, 180);
  });
  searchDialog?.addEventListener("close", () => {
    clearTimeout(searchTimer);
    searchRequest?.abort();
  });
})();
