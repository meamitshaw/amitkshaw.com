#!/usr/bin/env node
/* =========================================================
   update-share-images.mjs
   One-off: points the home page and the Thinking hub at their new
   share images (assets/og/home.jpg and assets/og/thinking.jpg).

   Changes only the og:image and twitter:image tags in index.html and
   thinking.html. The Person schema's profile image is left alone.
   Safe to run more than once.

   Usage:  node update-share-images.mjs   then   npm run prerender:thinking
   ========================================================= */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));

const jobs = [
  { file: "index.html", image: "https://www.amitkshaw.com/assets/og/home.jpg" },
  { file: "thinking.html", image: "https://www.amitkshaw.com/assets/og/thinking.jpg" }
];

console.log("");

jobs.forEach(({ file, image }) => {

  const abs = path.join(ROOT, file);
  if (!fs.existsSync(abs)) { console.log(`  - ${file}  (not found)`); return; }

  const src = fs.readFileSync(abs, "utf8");

  /* <meta property="og:image" content="..."> and <meta name="twitter:image" content="...">, on one line or several */
  const re = /(<meta\s+(?:property="og:image"|name="twitter:image")\s+content=")([^"]*)(")/g;

  let count = 0;
  const out = src.replace(re, (m, a, current, c) => {
    if (current === image) { return m; }
    count++;
    return a + image + c;
  });

  if (!count) { console.log(`  - ${file}  (already up to date or no share tags found)`); return; }

  fs.writeFileSync(abs, out, "utf8");
  console.log(`  ok ${file}  (${count} tag${count === 1 ? "" : "s"} updated)`);
});

console.log("");
