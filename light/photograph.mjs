// Photographs the wall as Santa Fe is lit right now, wide for a computer and narrow for a phone.
// Usage: node photograph.mjs <checkout of 0vertrained.github.io> <out-dir> [instant, or now]
import { mkdir, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";

const [site, out, at] = process.argv.slice(2);
if (!site || !out) throw new Error("Usage: node photograph.mjs <site> <out-dir> [instant]");
const here = path.dirname(fileURLToPath(import.meta.url));
const when = at ? new Date(at) : new Date();

// Drawn in software where there is no graphics card, as on GitHub's machines.
const args = ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"];
const browser = await chromium.launch({ channel: "chrome", args });
try {
  const page = await browser.newPage({ viewport: { width: 900, height: 700 }, deviceScaleFactor: 2 });
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));

  // The page and the portfolio's files come from the disk, so nothing is fetched from anywhere.
  await page.route("**/*", (route) => {
    const { hostname, pathname } = new URL(route.request().url());
    if (hostname !== "wall.test") return route.abort();
    return route.fulfill({ path: pathname === "/" ? path.join(here, "wall.html") : path.join(site, path.normalize(pathname)) });
  });
  await page.goto("http://wall.test/");
  await page.waitForFunction(() => document.title === "ready", null, { timeout: 60_000 });

  await mkdir(out, { recursive: true });
  for (const shape of ["wide", "narrow"]) {
    await page.evaluate(([name, instant]) => window.photograph(name, instant), [shape, when.toISOString()]);
    const png = await page.locator(".wall").screenshot({ omitBackground: true });
    const webp = await page.evaluate(async (base64) => {
      const image = await createImageBitmap(await (await fetch(`data:image/png;base64,${base64}`)).blob());
      const canvas = new OffscreenCanvas(image.width, image.height);
      canvas.getContext("2d").drawImage(image, 0, 0);
      const bytes = new Uint8Array(await (await canvas.convertToBlob({ type: "image/webp", quality: 0.86 })).arrayBuffer());
      return btoa(Array.from(bytes, (byte) => String.fromCharCode(byte)).join(""));
    }, png.toString("base64"));
    const file = path.join(out, `${shape}.webp`);
    await writeFile(file, Buffer.from(webp, "base64"));
    console.log(`${file}  ${Math.round((await stat(file)).size / 1024)} KB  ${when.toISOString()}`);
  }
  if (errors.length) throw new Error(errors.join("\n"));
} finally {
  await browser.close();
}
