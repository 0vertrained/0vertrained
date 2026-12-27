// Makes the pictures of the eight projects, to img/: one that stands two to a row on a computer, and one that fills
// the width of a phone. Each is the first screen of the project's case study on the portfolio, at the hour it has
// there. Three projects have no case study yet, and get a word, an hour and an exhibit here (exhibits.html).
// Usage: npm install --prefix ../light, then: node build.mjs <checkout of 0vertrained.github.io> [name ...]
import { mkdir, readFile, stat, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const { chromium } = createRequire(path.join(here, "../light/"))("playwright-core");
const [site, ...only] = process.argv.slice(2);
if (!site) throw new Error("Usage: node build.mjs <checkout of 0vertrained.github.io> [name ...]");
const img = path.join(here, "../img");

// In the order they stand in, which is the order of their hours. The finding comes line by line, to stay clear of what
// hangs beside it; `what` and `made` are the two lines under it.
const TILES = [
  { name: "ensemble", finding: ["I built a team of", "agents. One agent", "was enough."], what: "AI agent team", made: "TypeScript, Node" },
  { name: "overtrained", finding: ["One answer", "each morning."], what: "Training app", made: "React, Supabase, Swift" },
  { name: "caduceus", finding: ["100% on clean", "cases. So I wrote", "messy ones."], what: "Insurance approvals", made: "Python, FastAPI, React" },
  { name: "switchyard", finding: ["The cheap", "model was the", "wrong one."], what: "LLM gateway", made: "Python, Postgres, Kubernetes" },
  { name: "true-count", finding: ["Kill it three", "times. The count", "stays right."], what: "Stream processing", made: "Kafka, Flink, Cassandra", word: "TRUE COUNT", at: "2026-12-26T15:40:00-07:00", pan: -0.3 },
  { name: "ask-first", finding: ["If no is harder", "than yes, it", "isn’t sent."], what: "Consent screens", made: "GraphQL, Spring Boot, React", word: "ASK FIRST", at: "2026-12-26T16:18:00-07:00", pan: -0.2 },
  { name: "claims-lakehouse", finding: ["9,625 denials,", "or 6,672? Every", "gap has a cause."], what: "Data pipeline", made: "Databricks, SQL, Python", word: "LAKEHOUSE", at: "2026-12-26T17:10:00-07:00", pan: 0.4 },
  { name: "lattice", finding: ["The robot is", "blocked. The", "mission isn’t."], what: "Robot fleet", made: "Rust, ROS 2, MuJoCo" },
];

const STYLE = `
  .top, .lead__words { display: none !important; }
  .lead { grid-template-columns: 500px minmax(0, 1fr) !important; gap: 0 56px !important; }
  .lead h1 { max-width: none; margin: 0; line-height: 1.02 !important; white-space: nowrap; }
  .lead__show { grid-area: 1 / 2 / 3 / 3 !important; }
  .about { position: absolute; left: 48px; bottom: 40px; margin: 0; color: var(--ink); font-stretch: 102%; }
  .about span { display: block; }
  .in-pair .lead h1 { font-size: 57px !important; }
  .in-pair .about { font: 660 34px/1.22 var(--sans); }
  .in-pair .about span + span { font-weight: 480; }
  .on-phone .lead h1 { font-size: 58px !important; }
  .on-phone .about { bottom: 30px; font: 620 47px/1.2 var(--sans); }
  .on-phone .about span + span { display: none; }
`;
const SHAPES = {
  // Two to a row in 846 pixels, 12 apart. The gap is part of the picture, since a README can't set one.
  "in-pair": { width: 417, height: 219, left: (i) => (i % 2 ? 6 : 0), around: 6, under: 6 },
  "on-phone": { width: 440, height: 231, left: () => 0, around: 0, under: 6 },
};

const exhibits = await readFile(path.join(here, "exhibits.html"), "utf8");

/** A case study's page with these lines for its finding, and for a project without one another word, hour and exhibit. */
async function pageFor({ name, word, at, pan, finding }) {
  const file = (project) => readFile(path.join(site, "work", project, "index.html"), "utf8");
  const html = (await file(word ? "switchyard" : name)).replace(/(<h1 id="title">)[\s\S]*?<\/h1>/, `$1${finding.join("<br>")}</h1>`);
  if (!word) return html;
  const exhibit = exhibits.split(`<template id="${name}">`)[1].split("</template>")[0];
  return html
    .replace(/data-word="[^"]*"/, `data-word="${word}"`)
    .replace(/(<article [^>]*)data-at="[^"]*" data-pan="[^"]*"/, `$1data-at="${at}" data-pan="${pan}"`)
    .replace(/<figure class="lead__show[\s\S]*?<\/figure>/, `<figure class="lead__show">${exhibit}</figure>`)
    .replace("</head>", `${exhibits.split("</template>").at(-1)}</head>`);
}

const args = ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"];
const browser = await chromium.launch({ channel: "chrome", args });
try {
  // Without motion every part is at once where it has something to show.
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 2, reducedMotion: "reduce" });
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.route("**/*", async (route) => {
    const { hostname, pathname } = new URL(route.request().url());
    if (hostname !== "wall.test") return route.abort();
    const tile = TILES.find(({ name }) => pathname === `/work/${name}/`);
    if (tile) return route.fulfill({ contentType: "text/html", body: await pageFor(tile) });
    if (pathname.startsWith("/tiles/")) return route.fulfill({ path: path.join(here, "..", path.normalize(pathname)) });
    return route.fulfill({ path: path.join(site, path.normalize(pathname)) });
  });

  for (const [i, tile] of TILES.entries()) {
    if (only.length && !only.includes(tile.name)) continue;
    await page.goto(`http://wall.test/work/${tile.name}/?live&still`);
    await page.addStyleTag({ content: STYLE });
    await page.evaluate(({ what, made }) => {
      document.body.insertAdjacentHTML("beforeend", `<p class="about"><span>${what}</span><span>${made}</span></p>`);
      drawTallies();
      dispatchEvent(new Event("resize"));

      /** Strokes in gates of five, each a little off, as True Count's page draws them. The last ones came late. */
      function drawTallies() {
        const wobble = (seed) => (Math.abs(Math.sin(seed * 12.9898) * 43758.5453) % 1) - 0.5;
        for (const tally of document.querySelectorAll("[data-tally]")) {
          tally.innerHTML = tally.dataset.tally.split(" ").map((hour, h) => {
            const [strokes, late] = hour.split("/").map(Number);
            const gates = [];
            for (let i = 0; i < strokes; i++) {
              const w = (n) => wobble((h * 31 + i) * 7 + n);
              const x = 3 + (i % 5) * 4.6;
              const line = i % 5 === 4
                ? `M${0.6 + w(1)} ${9.6 + w(2)}L${19.4 + w(3)} ${2.4 + w(4)}`
                : `M${x + w(1) * 0.9} ${0.8 + w(2)}L${x + w(3) * 0.9} ${11.2 + w(4)}`;
              gates[Math.floor(i / 5)] = `${gates[Math.floor(i / 5)] ?? ""}<path d="${line}"${i >= strokes - late ? ' class="late"' : ""}/>`;
            }
            return `<div>${gates.map((gate) => `<svg viewBox="0 0 20 12">${gate}</svg>`).join("")}</div>`;
          }).join("");
        }
      }
    }, tile);
    await page.waitForSelector("html.drawn", { timeout: 60_000 });
    await page.waitForTimeout(5000); // until the part is laid out, and the wall drawn in full

    for (const [shape, { width, height, left, around, under }] of Object.entries(SHAPES)) {
      await page.evaluate((name) => {
        document.body.classList.remove("in-pair", "on-phone");
        document.body.classList.add(name);
        return new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
      }, shape);
      const png = await page.screenshot();
      const webp = await page.evaluate(async ([base64, w, h, x, wide, high]) => {
        const image = await createImageBitmap(await (await fetch(`data:image/png;base64,${base64}`)).blob(), { resizeWidth: w * 2, resizeHeight: h * 2, resizeQuality: "high" });
        const canvas = new OffscreenCanvas(wide * 2, high * 2);
        const ctx = canvas.getContext("2d");
        ctx.beginPath();
        ctx.roundRect(x * 2, 0, w * 2, h * 2, 16);
        ctx.clip();
        ctx.drawImage(image, x * 2, 0);
        const bytes = new Uint8Array(await (await canvas.convertToBlob({ type: "image/webp", quality: 0.88 })).arrayBuffer());
        return btoa(Array.from(bytes, (byte) => String.fromCharCode(byte)).join(""));
      }, [png.toString("base64"), width, height, left(i), width + around, height + under]);
      const file = path.join(img, shape === "on-phone" ? "phone" : "", `${tile.name}.webp`);
      await mkdir(path.dirname(file), { recursive: true });
      await writeFile(file, Buffer.from(webp, "base64"));
      console.log(`${path.relative(process.cwd(), file)}  ${Math.round((await stat(file)).size / 1024)} KB`);
    }
  }
  if (errors.length) throw new Error(errors.join("\n"));
} finally {
  await browser.close();
}
