"use strict";

const { copyFileSync, cpSync, mkdirSync, rmSync } = require("node:fs");
const { join } = require("node:path");

const root = join(__dirname, "..");
const source = join(root, "preview", "public");
const output = join(root, ".vercel-static");

rmSync(output, { recursive: true, force: true });
mkdirSync(output);
cpSync(join(source, "assets"), join(output, "assets"), { recursive: true });
for (const name of ["app.js", "content.js", "style.css"]) {
  copyFileSync(join(source, name), join(output, name));
}
