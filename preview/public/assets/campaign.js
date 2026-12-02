(() => {
  const interval = 6500;

  function mount(root, render, signal) {
    const chapters = [...root.querySelectorAll("[data-chapter]")];
    const toggle = root.querySelector("[data-campaign-play]");
    if (chapters.length < 2 || !toggle) return;
    const preference = matchMedia("(prefers-reduced-motion: reduce)");
    let current = 0;
    let paused = preference.matches || root.dataset.autoplay === "false";
    let visible = false;
    let hovering = false;
    let timer;
    let progress;
    let startedAt;
    let remaining = interval;

    toggle.hidden = false;
    function stop() {
      if (timer === undefined) return;
      clearTimeout(timer);
      timer = undefined;
      remaining = Math.max(remaining - (performance.now() - startedAt), 0);
      progress?.pause();
    }

    function update() {
      const canPlay =
        !paused &&
        visible &&
        !document.hidden &&
        !hovering &&
        (!root.contains(document.activeElement) ||
          document.activeElement === toggle) &&
        !window.Shopify?.designMode;
      toggle.textContent = paused ? toggle.dataset.play : toggle.dataset.pause;
      root.dataset.running = String(canPlay);
      if (!canPlay) {
        stop();
        return;
      }
      if (timer !== undefined) return;
      startedAt = performance.now();
      timer = setTimeout(
        () => show((current + 1) % chapters.length),
        remaining,
      );
      if (!preference.matches) {
        progress ??= chapters[current]
          .querySelector(".campaign-meter")
          ?.animate([{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }], {
            duration: interval,
            fill: "forwards",
          });
        progress?.play();
      }
    }

    function show(index) {
      if (index < 0 || index >= chapters.length) return;
      stop();
      progress?.cancel();
      progress = undefined;
      remaining = interval;
      if (index !== current) {
        const previous = current;
        current = index;
        render(index, previous);
        chapters.forEach((button, i) =>
          button.setAttribute("aria-pressed", String(i === current)),
        );
      }
      update();
    }

    const listen = (target, event, handler) =>
      target.addEventListener(event, handler, { signal });
    chapters.forEach((chapter, index) => {
      listen(chapter, "click", () => show(index));
      listen(chapter, "keydown", (event) => {
        let next;
        switch (event.key) {
          case "ArrowLeft":
            next = (index + chapters.length - 1) % chapters.length;
            break;
          case "ArrowRight":
            next = (index + 1) % chapters.length;
            break;
          case "Home":
            next = 0;
            break;
          case "End":
            next = chapters.length - 1;
            break;
          default:
            return;
        }
        event.preventDefault();
        chapters[next].focus();
        show(next);
      });
    });
    listen(toggle, "click", () => {
      paused = !paused;
      update();
    });
    listen(root, "focusin", update);
    listen(root, "focusout", () => queueMicrotask(update));
    listen(root, "pointerover", (event) => {
      if (
        event.pointerType === "touch" ||
        !event.target.closest(".campaign-actions a, [data-chapter]")
      )
        return;
      hovering = true;
      update();
    });
    listen(root, "pointerout", (event) => {
      if (
        !hovering ||
        event.relatedTarget?.closest?.(".campaign-actions a, [data-chapter]")
      )
        return;
      hovering = false;
      update();
    });
    listen(preference, "change", () => {
      if (preference.matches) {
        paused = true;
        stop();
        progress?.cancel();
        progress = undefined;
        remaining = interval;
      }
      update();
    });
    listen(document, "visibilitychange", update);
    const observer = new IntersectionObserver(
      ([entry]) => {
        visible = entry.intersectionRatio >= 0.3;
        update();
      },
      { threshold: 0.3 },
    );
    observer.observe(root);
    signal?.addEventListener(
      "abort",
      () => {
        observer.disconnect();
        stop();
        progress?.cancel();
      },
      { once: true },
    );
    update();
    return { show };
  }

  window.FormantCampaign = { mount };
})();
