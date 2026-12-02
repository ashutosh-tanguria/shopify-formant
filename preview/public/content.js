"use strict";
(() => {
  const content = {
    campaigns: [
      {
        product: "field-01",
        name: "Field / 01",
        category: "Desktop audio",
        lines: ["Sound, in", "good form."],
        copy: "A considered listening object for the spaces we live and work in.",
        image: "campaign-field",
        mobile: "field-mobile",
        alt: "Carbon Field speaker on a limestone plinth in afternoon light",
      },
      {
        product: "grid-04",
        name: "Grid / 04",
        category: "Mechanical keyboard",
        lines: ["Room to", "focus."],
        copy: "A compact keyboard that gives the desk back to you.",
        image: "campaign-grid",
        mobile: "grid-mobile",
        alt: "Ivory Grid keyboard with an orange key on a sunlit worktop",
      },
      {
        product: "drift-02",
        name: "Drift / 02",
        category: "Wireless earbuds",
        lines: ["Take the", "quiet with you."],
        copy: "Soft edges and a pocket-sized case for the hours in between.",
        image: "campaign-drift",
        mobile: "drift-mobile",
        alt: "Open Drift earbud case lit from the side on honed stone",
      },
    ],
    angles: {
      "speaker-ink": ["field-carbon-top", "Overhead"],
      "speaker-chalk": ["field-top", "Overhead"],
      "speaker-signal": ["field-signal-top", "Overhead"],
      buds: ["drift-closed", "Closed case"],
      ring: ["orbit-profile", "Side profile"],
      keyboard: ["grid-top", "Overhead"],
      stand: ["lift-profile", "Front profile"],
      cable: ["line-flat", "Overhead"],
    },
    story: [
      {
        product: "field-01",
        name: "Field",
        category: "Desktop audio",
        heading: "Turn the room down.",
        image: "study-field",
        alt: "Carbon Field speaker on a dark plinth with its orange dial catching the light",
        copy: "A perforated face holds the light. One orange dial gives your hand a place to land.",
      },
      {
        product: "drift-02",
        name: "Drift",
        category: "Wireless earbuds",
        heading: "A small case for getting away.",
        image: "study-drift",
        alt: "Open Drift case and its two ivory earbuds under a shaft of light",
        copy: "Two rounded buds sit in a shallow case. The seam tells you which way it opens.",
      },
      {
        product: "orbit-03",
        name: "Orbit",
        category: "Wearable",
        heading: "Light follows the curve.",
        image: "study-orbit",
        alt: "Brushed steel Orbit ring against a slate ledge",
        copy: "A brushed outer band catches light as it turns. The dark inner curve sits against the hand.",
      },
      {
        product: "grid-04",
        name: "Grid",
        category: "Keyboard",
        heading: "Room for the next thought.",
        image: "study-grid",
        alt: "Ivory Grid keyboard with an orange corner key on an olive-grey desk",
        copy: "Ivory keys, a charcoal border and one orange key at the corner. The compact layout leaves space around it.",
      },
      {
        product: "lift-05",
        name: "Lift",
        category: "Speaker stand",
        heading: "Give sound some air.",
        image: "study-lift",
        alt: "Lift speaker stand with its graphite plates and centered metal support",
        copy: "Two graphite plates meet at one metal support. Raise Field off the desk and clear the surface beneath it.",
      },
      {
        product: "line-06",
        name: "Line",
        category: "Braided USB-C lead",
        heading: "Follow the line.",
        image: "study-line",
        alt: "Dark braided Line cable with two USB-C plugs on brown stone",
        copy: "A braided lead with a USB-C plug at either end. Coil it when the desk is done for the day.",
      },
    ],
    systems: [
      {
        id: "listening",
        name: "The Listening System",
        image: "campaign-field",
        items: ["field-01", "lift-05", "line-06"],
        copy: "Set up a dedicated corner for sound.",
      },
      {
        id: "focus",
        name: "The Focus System",
        image: "studio",
        items: ["grid-04", "line-06"],
        copy: "Start with the objects you reach for at the desk.",
      },
      {
        id: "carry",
        name: "The Everyday Carry",
        image: "campaign-drift",
        items: ["drift-02", "orbit-03"],
        copy: "Two small objects for the space beyond the desk.",
      },
      {
        id: "workspace",
        name: "The Complete Workspace",
        image: "campaign-grid",
        items: ["field-01", "grid-04", "lift-05", "line-06"],
        copy: "Bring listening and typing together on one surface.",
      },
    ],
    articles: {
      "a-quieter-workspace": {
        title: "A quieter workspace",
        image: "studio",
        alt: "Grid keyboard on a mineral desk in morning light",
        summary: "Leave space for the objects you use every day.",
        body: [
          [
            "Start with the surface",
            "The first object to choose is the desk itself. Observe where you write, where the light falls and what your hands reach for. Keep that part of the surface clear before adding anything.",
          ],
          [
            "Give each object a place",
            "A compact keyboard can leave room for a notebook. Move charging leads toward the back edge and keep the one you use most often within reach. Try the arrangement for a week and move anything that gets in your way.",
          ],
        ],
      },
      "sound-and-space": {
        title: "The space around sound",
        image: "field-space",
        alt: "Speaker on a shelf in a narrow sunlit alcove",
        summary: "A listening corner begins with the room itself.",
        body: [
          [
            "Listen from where you sit",
            "Start with where you actually spend your time. A chair near a window and a desk against a wall place a speaker differently. Try a few stable positions at a comfortable volume and listen from the same seat.",
          ],
          [
            "Make room for a change",
            "Small moves can change the way the setup feels. Leave enough room to reach the controls and follow the placement guidance that comes with any powered device.",
          ],
        ],
      },
      "the-smallest-detail": {
        title: "The smallest detail",
        image: "field-control",
        alt: "The orange dial on the Field enclosure",
        summary: "What a single physical control can tell you.",
        body: [
          [
            "Start with the hand",
            "A control is part of the shape of an object. Its edge, texture and position convey how you might use it before any label comes into view.",
          ],
          [
            "Give color a purpose",
            "The orange dial on Field makes a small part of the enclosure easy to find. When color appears once, it can guide attention without adding another instruction.",
          ],
        ],
      },
    },
    products: {
      "field-01": {
        title: "A place for sound.",
        image: "field-space",
        alt: "Field speaker on a shelf",
        detail: "field-control",
        copy: "A perforated face and one orange dial give this desktop concept a shape and point of contact you can find at a glance.",
        extra: "Explore the listening system",
        href: "/configure",
      },
      "drift-02": {
        title: "Ready when you step out.",
        image: "campaign-drift",
        alt: "Drift earbuds in their open case",
        detail: "drift-detail",
        copy: "The shallow charging case is part of the design. Rounded edges and a visible opening seam give it a clear orientation in the hand.",
        extra: "Explore Everyday Carry",
        href: "/configure?system=carry",
      },
      "orbit-03": {
        title: "Material at a smaller scale.",
        image: "campaign-orbit",
        alt: "Brushed steel Orbit ring on slate",
        detail: "orbit-detail",
        copy: "The outside catches light in a continuous brushed band. The interior meets the hand in a darker, rounded surface.",
        extra: "Read the sizing guide",
        href: "/ring-sizing",
      },
      "grid-04": {
        title: "Keep the useful keys close.",
        image: "campaign-grid",
        alt: "Grid keyboard on an ash worktop",
        detail: "grid-detail",
        copy: "An ivory key field sits in a charcoal perimeter. A single orange key marks the upper corner of the compact layout.",
        extra: "Build the Focus System",
        href: "/configure?system=focus",
      },
      "lift-05": {
        title: "A quieter point of support.",
        image: "stand",
        alt: "Lift speaker stand with a single centered post",
        detail: "stand-detail",
        copy: "Two thin platforms meet at one central post. The small base leaves a clear edge around the object it supports.",
        extra: "Pair it with Field",
        href: "/configure?extras=lift-05",
      },
      "line-06": {
        title: "A little less on the desk.",
        image: "cable",
        alt: "Line braided cable coiled on stone",
        detail: "cable-detail",
        copy: "A soft braided surface and small connectors give the lead a consistent profile from one end to the other.",
        extra: "Check compatibility",
        href: "/compatibility",
      },
    },
    additionalViews: {
      "field-01": [
        ["field-top", "Mineral top"],
        ["field-side", "Carbon profile"],
        ["field-finishes", "All finishes"],
        ["field-evening", "Carbon after dark"],
      ],
      "drift-02": [
        ["drift-closed", "Closed case"],
        ["drift-single", "Earbud"],
      ],
      "orbit-03": [
        ["orbit-profile", "Profile"],
        ["orbit-material", "Brushed finish"],
      ],
      "grid-04": [
        ["grid-top", "Overhead"],
        ["grid-side", "Profile"],
      ],
      "lift-05": [["lift-profile", "Profile"]],
      "line-06": [["line-flat", "Overhead"]],
    },
    support: {
      terms: [
        "Terms of use",
        "FORMANT is a portfolio demonstration.",
        "Concept products",
        "The catalog, inventory and checkout illustrate a shopping experience. Submitting a demo checkout does not create a sales contract. Product imagery describes a design concept.",
      ],
      warranty: [
        "Warranty",
        "Warranty information for FORMANT concepts.",
        "Demo purchases",
        "There are no demo shipments or warranty claims. Warranty duration and eligibility belong to the seller of any physical product.",
      ],
      compatibility: [
        "Compatibility",
        "Plan the connections around your desk.",
        "Check before you pair",
        "The Studio groups concept objects by use. For real equipment, compare device and accessory specifications including connector, required power, supported data rate and physical clearance.",
      ],
      "ring-sizing": [
        "Ring sizing",
        "A guide to checking the fit of a wearable ring.",
        "Use the correct sizing kit",
        "Finger size can vary across the day and between hands. A manufacturer-supplied sizing kit can help you check the intended finger before purchase. The Orbit concept does not have a verified fit chart.",
      ],
      "product-care": [
        "Product care",
        "Practical care for everyday hardware.",
        "Start with the manufacturer’s guide",
        "Disconnect powered objects before cleaning. Use the cleaning methods and materials specified by the maker. Avoid applying liquids to ports, perforations and controls.",
      ],
      "order-tracking": [
        "Order tracking",
        "The demonstration does not create orders.",
        "Where to track a real order",
        "Use the order-status page linked from a merchant’s order confirmation or your account on the store where you bought the item.",
      ],
      "design-philosophy": [
        "Design philosophy",
        "Considered technology for modern living.",
        "Form follows use",
        "A desk or bedside table is already a collection of things. We imagine hardware that can find a place there through a clear outline, a quiet finish and a control that feels self-explanatory.",
      ],
      materials: [
        "Materials and design",
        "A closer look at the surfaces of the collection.",
        "Let light show the surface",
        "Perforated metal, brushed grain, molded curves and braided textile give neighboring objects a distinct texture. These are concept material studies.",
      ],
    },
  };

  const art = (name, alt, classes = "", eager = false) => {
    const isCard = ["primary", "alternate"].includes(classes);
    const desktop = isCard ? "25vw" : "50vw";
    const mobile = isCard ? "50vw" : "100vw";
    const wide =
      /^(study-[a-z]+|campaign-(field|grid|drift)|field-(form|material|control|space)|studio|interior)$/.test(
        name,
      );
    return `<img class="${classes}" src="/assets/${name}.webp" srcset="/assets/${name}-420.webp 420w, /assets/${name}-768.webp 768w, /assets/${name}.webp ${wide ? 1536 : 1024}w" sizes="${eager ? "100vw" : `(max-width: 720px) ${mobile}, ${desktop}`}" alt="${alt}" width="${wide ? 1536 : 1024}" height="1024" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'}>`;
  };
  const matrix = `<span class="matrix-mark" aria-hidden="true">${Array.from({ length: 25 }, () => "<i></i>").join("")}</span>`;
  function campaignScene(c, index) {
    return `<picture class="campaign-frame" data-frame="${index}"><source media="(max-width: 720px)" srcset="/assets/${c.mobile}-420.webp 420w, /assets/${c.mobile}-768.webp 768w" sizes="100vw">${art(c.image, c.alt, "campaign-image", true)}</picture>
      <div class="campaign-copy"><div class="campaign-model"><span></span>${c.name} / ${c.category}</div>
      <h1>${c.lines.map((line) => `<span class="campaign-line"><span>${line}</span></span>`).join("")}</h1>
      <p>${c.copy}</p><div class="campaign-actions"><a class="btn" href="/product/${c.product}">Explore ${c.name}</a><a class="campaign-collection" href="/collection">Shop all objects</a></div></div>`;
  }
  function campaignMarkup() {
    const campaigns = content.campaigns;
    return `<section class="campaign" data-preview-campaign aria-label="FORMANT campaign"><div id="campaign-scene">${campaignScene(campaigns[0], 0)}</div>
      ${matrix}<div class="campaign-controls" role="group" aria-label="Campaign chapters">${campaigns.map((item, index) => `<button type="button" data-chapter data-campaign="${index}" aria-pressed="${index === 0}"><i class="campaign-meter" aria-hidden="true"></i><span>0${index + 1}</span> ${item.name.split(" / ")[0]}</button>`).join("")}<button class="campaign-play" type="button" data-campaign-play data-play="Play" data-pause="Pause" hidden>Pause</button></div></section>`;
  }
  Object.assign(content, { art, matrix, campaignScene, campaignMarkup });
  if (typeof module === "object" && module.exports) module.exports = content;
  else window.FormantContent = content;
})();
