(() => {
  const { gsap, ScrollTrigger, Flip } = window;
  if (!gsap || !ScrollTrigger || !Flip) return;
  gsap.registerPlugin(ScrollTrigger, Flip);

  const scopes = new Map();
  const motionQuery = matchMedia("(prefers-reduced-motion: reduce)");
  const enabled = () =>
    !motionQuery.matches && document.body.dataset.motion !== "off";
  const ease = "power3.out";
  let refreshFrame;
  function refresh() {
    cancelAnimationFrame(refreshFrame);
    refreshFrame = requestAnimationFrame(() => ScrollTrigger.refresh());
  }

  function unmount(root) {
    scopes.get(root)?.revert();
    scopes.delete(root);
  }

  function objectStory(track, wide) {
    const stage = track.querySelector(".object-stage");
    const scenes = [...stage.querySelectorAll("[data-object-scene]")];
    const links = [...stage.querySelectorAll("[data-object-link]")];
    if (!wide || scenes.length < 2) {
      if (!window.Shopify?.designMode)
        for (const scene of scenes) {
          gsap.fromTo(
            scene.querySelector("img"),
            { yPercent: 3, scale: 1.07 },
            {
              yPercent: -3,
              scale: 1.07,
              ease: "none",
              scrollTrigger: {
                trigger: scene,
                start: "top bottom",
                end: "bottom top",
                scrub: true,
              },
            },
          );
        }
      return;
    }
    if (window.Shopify?.designMode) return;

    let active = -1;
    function mark(index) {
      if (index === active) return;
      active = index;
      scenes.forEach((scene, i) => {
        scene.inert = i !== index;
      });
      links.forEach((link, i) => {
        if (i === index) link.setAttribute("aria-current", "step");
        else link.removeAttribute("aria-current");
      });
    }

    const offset = () => {
      const top = document.querySelector(".top")?.offsetHeight || 0;
      stage.style.setProperty("--story-offset", top + "px");
      return top;
    };
    const duration = scenes.length - 1;
    const timeline = gsap.timeline({
      onUpdate() {
        mark(Math.min(scenes.length - 1, Math.floor(this.time() + 0.25)));
      },
      scrollTrigger: {
        trigger: stage,
        start: () => "top top+=" + offset(),
        end: () => "+=" + Math.round(innerHeight * 0.51 * duration),
        pin: true,
        scrub: 0.38,
        invalidateOnRefresh: true,
      },
    });
    const masks = [
      "inset(0 100% 0 0)",
      "inset(100% 0 0 0)",
      "inset(0 0 0 100%)",
    ];
    stage.classList.add("is-pinned");
    offset();
    gsap.set(scenes.slice(1), { visibility: "hidden" });
    mark(0);
    scenes.forEach((scene, index) => {
      if (!index) return;
      const start = index - 0.62;
      timeline
        .set(scene, { visibility: "visible" }, start)
        .fromTo(
          scene,
          { clipPath: masks[(index - 1) % masks.length] },
          {
            clipPath: "inset(0 0% 0% 0%)",
            ease: "power2.inOut",
            duration: 0.55,
            immediateRender: false,
          },
          start,
        )
        .fromTo(
          scene.querySelector("img"),
          { scale: 1.12 },
          { scale: 1, ease, duration: 0.6, immediateRender: false },
          start,
        )
        .fromTo(
          scene.querySelector(".object-caption"),
          { y: 22, opacity: 0.6 },
          { y: 0, opacity: 1, ease, duration: 0.42, immediateRender: false },
          start + 0.12,
        )
        .set(scenes[index - 1], { visibility: "hidden" }, start + 0.56);
    });
    timeline.fromTo(
      stage.querySelector(".object-progress i"),
      { scaleX: 1 / scenes.length },
      { scaleX: 1, ease: "none", duration },
      0,
    );

    const navigation = stage.querySelector(".object-index");
    function jump(event) {
      const button = event.target.closest("[data-object-link]");
      if (
        !button ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      )
        return;
      const index = links.indexOf(button);
      if (index < 0) return;
      event.preventDefault();
      const trigger = timeline.scrollTrigger;
      const position = (index ? index - 0.035 : 0.015) / duration;
      window.scrollTo({
        top: trigger.start + (trigger.end - trigger.start) * position,
        behavior: "smooth",
      });
    }
    navigation.addEventListener("click", jump);
    return () => {
      navigation.removeEventListener("click", jump);
      stage.classList.remove("is-pinned");
      stage.style.removeProperty("--story-offset");
      scenes.forEach((scene) => {
        scene.inert = false;
      });
      links.forEach((link) => link.removeAttribute("aria-current"));
    };
  }

  function mount(root) {
    unmount(root);
    if (!root || document.body.dataset.motion === "off") return;
    const responsive = gsap.matchMedia();
    scopes.set(root, responsive);
    responsive.add(
      {
        allow: "(prefers-reduced-motion: no-preference)",
        wide: "(min-width: 900px) and (min-height: 640px)",
      },
      ({ conditions }) => {
        if (!conditions.allow) return;
        const hero = root.querySelector(".campaign");
        let opening;
        if (hero && scrollY < 100 && !window.Shopify?.designMode) {
          const visible =
            hero.querySelector("[data-native-scene]:not([hidden])") || hero;
          opening = gsap
            .timeline({ defaults: { ease, clearProps: "transform,opacity" } })
            .from(
              visible.querySelectorAll(".campaign-line > span"),
              { yPercent: 105, stagger: 0.09, duration: 0.68 },
              0,
            )
            .from(
              visible.querySelectorAll(".campaign-copy p, .campaign-actions"),
              { opacity: 0, y: 9, stagger: 0.06, duration: 0.42 },
              0.22,
            );
          if (visible.querySelector(".campaign-image"))
            opening.from(
              visible.querySelector(".campaign-image"),
              { scale: 1.035, duration: 0.92 },
              0,
            );
          if (visible.querySelector(".matrix-mark i"))
            opening.from(
              visible.querySelectorAll(".matrix-mark i"),
              {
                scale: 0,
                stagger: { grid: [5, 5], from: "start", amount: 0.34 },
                duration: 0.35,
              },
              0.06,
            );
          hero.addEventListener("pointerdown", finish, { once: true });
          hero.addEventListener("focusin", finish, { once: true });
        }
        function finish() {
          opening?.progress(1);
        }

        for (const element of conditions.wide
          ? root.querySelectorAll("[data-motion-reveal]")
          : []) {
          gsap.from(element, {
            y: 14,
            duration: 0.68,
            ease,
            scrollTrigger: { trigger: element, start: "top 90%", once: true },
          });
        }

        const story = root.querySelector(".object-story");
        const clearStory = story
          ? objectStory(story, conditions.wide)
          : undefined;

        return () => {
          clearStory?.();
          hero?.removeEventListener("pointerdown", finish);
          hero?.removeEventListener("focusin", finish);
        };
      },
    );
    refresh();
  }

  function campaign(frame, copy) {
    if (!enabled() || !frame || !copy) return;
    gsap
      .timeline({
        defaults: { ease, clearProps: "transform,opacity,clipPath" },
      })
      .fromTo(
        frame,
        { clipPath: "inset(0 0 0 88%)" },
        { clipPath: "inset(0 0 0 0%)", duration: 0.78, ease: "power3.inOut" },
        0,
      )
      .from(
        frame.querySelector("img"),
        { scale: 1.046, duration: 0.88, overwrite: true },
        0,
      )
      .from(
        copy.querySelectorAll(".campaign-line > span"),
        { yPercent: 104, stagger: 0.065, duration: 0.56 },
        0.08,
      )
      .from(
        copy.querySelectorAll(".campaign-model, p, .campaign-actions"),
        { opacity: 0, y: 10, stagger: 0.06, duration: 0.3 },
        0.2,
      );
  }

  function image(element) {
    if (!enabled() || !element) return;
    gsap.killTweensOf(element);
    gsap.fromTo(
      element,
      { opacity: 0.55, scale: 1.014 },
      {
        opacity: 1,
        scale: 1,
        duration: 0.38,
        ease,
        clearProps: "opacity,transform",
      },
    );
  }

  function panel(element) {
    if (!enabled() || !element) return;
    gsap.fromTo(
      element,
      { x: 18, opacity: 0.65 },
      {
        x: 0,
        opacity: 1,
        duration: 0.28,
        ease,
        clearProps: "opacity,transform",
        overwrite: true,
      },
    );
  }

  function layout(element, change) {
    if (!enabled() || !element) return change();
    const before = Flip.getState(Array.from(element.children));
    change();
    Flip.from(before, {
      targets: Array.from(element.children),
      duration: 0.42,
      ease,
      absolute: true,
      onEnter: (items) =>
        gsap.fromTo(
          items,
          { opacity: 0.35 },
          { opacity: 1, duration: 0.25, clearProps: "opacity" },
        ),
    });
  }

  window.FormantMotion = {
    mount,
    unmount,
    refresh,
    image,
    panel,
    layout,
    campaign,
  };
  document.addEventListener("shopify:section:reorder", refresh);
  document.addEventListener("shopify:section:select", refresh);
  if (document.fonts) document.fonts.ready.then(refresh);
  window.addEventListener("pageshow", refresh);
  window.addEventListener("load", refresh);
})();
