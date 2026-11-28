// DealCheck entry program (Node 22, standard library only).
//
// What it does, in order:
//   1. reads the site from this repository's app/ folder and the screenshots
//      from screenshots/,
//   2. checks both against the competition's limits before anything is
//      handed in (index.html present, 3-4 screenshots, each at most 256 KiB),
//   3. copies them into the output directory,
//   4. writes /output/dossier.json with buildDossier from the kit's vendored
//      library (vendor/makefun-frontend.ts, unchanged).
//
// The site itself is plain static files: app/index.html plus its own
// modules, styles and deal data. Nothing it loads comes from the network.
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   MAKEFUN_OUTPUT_DIR=out node main.ts

import { cp, mkdir, readdir, stat, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-frontend.ts';

const REPO_ROOT = fileURLToPath(new URL('.', import.meta.url));
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's own caps, kept here so a bad build fails loudly here first.
const MAX_SCREENSHOTS = 4;
const MIN_SCREENSHOTS = 3;
const MAX_SCREENSHOT_BYTES = 262144; // 256 KiB
const DOSSIER_TEXT_MAX_BYTES = 163840;
const APP_MAX_FILES = 993;
const APP_MAX_BYTES = 16777216; // 16 MiB

async function requireFile(path, what) {
  const info = await stat(path).catch(() => null);
  if (!info || !info.isFile()) {
    throw new Error(`missing ${what}: ${path}`);
  }
  return info;
}

async function checkScreenshots(dir) {
  const names = (await readdir(dir)).filter((name) => !name.startsWith('.')).sort();
  if (names.length < MIN_SCREENSHOTS || names.length > MAX_SCREENSHOTS) {
    throw new Error(
      `screenshots: expected ${MIN_SCREENSHOTS}-${MAX_SCREENSHOTS} images, found ${names.length}`,
    );
  }
  for (const name of names) {
    if (!/^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/.test(name)) {
      throw new Error(`screenshots: bad file name ${name}`);
    }
    const info = await stat(join(dir, name));
    if (!info.isFile()) throw new Error(`screenshots: not a file: ${name}`);
    if (info.size > MAX_SCREENSHOT_BYTES) {
      throw new Error(`screenshots: ${name} is ${info.size} bytes, over 256 KiB`);
    }
  }
  return names;
}

async function copyTree(from, to) {
  await mkdir(to, { recursive: true });
  await cp(from, to, { recursive: true });
}

async function main() {
  const appDir = join(REPO_ROOT, 'app');
  const shotsDir = join(REPO_ROOT, 'screenshots');

  // Validate the entry before copying anything.
  await requireFile(join(appDir, 'index.html'), 'app/index.html');
  for (const moduleFile of ['main.js', 'data.js', 'filters.js', 'render.js', 'style.css']) {
    await requireFile(join(appDir, moduleFile), `app/${moduleFile}`);
  }
  const shotNames = await checkScreenshots(shotsDir);

  // Hand the site in: the whole app/ tree, then the screenshots.
  await copyTree(appDir, join(OUTPUT_DIR, 'app'));
  await copyTree(shotsDir, join(OUTPUT_DIR, 'screenshots'));

  // The dossier is what the judge reads: the first load's files and bytes,
  // the source, and the screenshots. The library writes it from the copied
  // files, so the dossier always matches exactly what was handed in.
  const dossier = buildDossier(OUTPUT_DIR, {
    text_max_bytes: DOSSIER_TEXT_MAX_BYTES,
    screenshots: { max: MAX_SCREENSHOTS, max_bytes: MAX_SCREENSHOT_BYTES },
    app_max_files: APP_MAX_FILES,
    app_max_bytes: APP_MAX_BYTES,
  });
  await writeFile(join(OUTPUT_DIR, 'dossier.json'), dossier);

  console.log(
    `dealcheck: handed in ${shotNames.length} screenshots, ` +
      `dossier ${Buffer.byteLength(dossier, 'utf8')} bytes -> ${OUTPUT_DIR}`,
  );
}

await main();
