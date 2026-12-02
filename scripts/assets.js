"use strict";
const { copyFileSync, mkdirSync } = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname, "..");
const packages = {
  "gsap.min.js": "gsap/dist/gsap.min.js",
  "ScrollTrigger.min.js": "gsap/dist/ScrollTrigger.min.js",
  "Flip.min.js": "gsap/dist/Flip.min.js",
  "instrument.woff2":
    "@fontsource-variable/instrument-sans/files/instrument-sans-latin-wght-normal.woff2",
  "plex.woff2":
    "@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-400-normal.woff2",
};
const preview = path.join(root, "preview/public/assets");
const theme = path.join(root, "theme/assets");
mkdirSync(theme, { recursive: true });
for (const [name, source] of Object.entries(packages)) {
  for (const target of [preview, theme]) {
    copyFileSync(
      path.join(root, "node_modules", source),
      path.join(target, name),
    );
  }
}
for (const name of ["motion.js", "campaign.js", "v3.css"]) {
  copyFileSync(path.join(preview, name), path.join(theme, name));
}
