"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { execFileSync } = require("node:child_process");
const catalog = require("../catalog/products.json");
const content = require("../preview/public/content");
const root = path.resolve(__dirname, "..");
const theme = path.join(root, "theme");
const preview = path.join(root, "preview");

function walk(directory) {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const filename = path.join(directory, entry.name);
    return entry.isDirectory() ? walk(filename) : [filename];
  });
}

let count = 0;
for (const filename of walk(theme)) {
  if (filename.endsWith(".json")) {
    const json = JSON.parse(fs.readFileSync(filename, "utf8"));
    if (json.sections) {
      for (const section of Object.values(json.sections)) {
        assert.ok(
          fs.existsSync(path.join(theme, "sections", section.type + ".liquid")),
          section.type,
        );
      }
    }
    count++;
  }
  if (!filename.endsWith(".liquid")) continue;
  const liquid = fs.readFileSync(filename, "utf8");
  if (path.dirname(filename) === path.join(theme, "sections")) {
    const schema = liquid.match(/{% schema %}([\s\S]+?){% endschema %}/);
    assert.ok(schema, filename);
    JSON.parse(schema[1]);
    count++;
  }
  for (const match of liquid.matchAll(/{% render '([^']+)'/g)) {
    assert.ok(
      fs.existsSync(path.join(theme, "snippets", match[1] + ".liquid")),
      match[1],
    );
  }
}

for (const filename of [
  ...walk(preview),
  ...walk(theme),
  ...walk(path.join(root, "scripts")),
]) {
  assert.ok(!filename.endsWith(".glb"), filename);
  if (filename.endsWith(".js"))
    execFileSync(process.execPath, ["--check", filename]);
}

const media = new Set([
  ...content.campaigns.map(({ mobile }) => mobile),
  ...Object.values(content.angles).map(([name]) => name),
  "interior",
  "studio",
  ...catalog.products.flatMap((product) =>
    product.variants.flatMap((variant) => [
      variant.image,
      variant.image + "-detail",
    ]),
  ),
  ...[
    content.campaigns,
    content.story,
    content.systems,
    Object.values(content.articles),
  ].flatMap((group) => group.map((item) => item.image)),
  ...Object.values(content.products).flatMap(({ image, detail }) => [image, detail]),
  ...Object.values(content.additionalViews).flatMap((views) =>
    views.map(([stem]) => stem),
  ),
]);
for (const name of media) {
  assert.ok(fs.existsSync(path.join(theme, "assets", name + ".webp")), name);
  for (const size of ["", "-420", "-768"]) {
    assert.ok(
      fs.existsSync(path.join(preview, "public/assets", name + size + ".webp")),
      name + size,
    );
  }
}
console.log(
  `Build passed: ${count} theme JSON/schema files, JS syntax, section/snippet references and ${media.size} responsive media sets.`,
);
