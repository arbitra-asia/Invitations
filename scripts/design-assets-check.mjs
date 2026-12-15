#!/usr/bin/env node
/**
 * v1 design-asset lint: naming + max-byte budgets under public/designs/,
 * plus existence checks for /designs/... paths referenced from src/designs/*.ts.
 *
 * Usage: node scripts/design-assets-check.mjs
 * Exit 0 when clean (or when no asset folders exist yet).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const designsPublic = path.join(root, 'public', 'designs');
const designsSrc = path.join(root, 'src', 'designs');

const KB = 1024;

/** @type {Array<{ test: (name: string) => boolean, max: number, label: string }>} */
const BUDGETS = [
  { test: (n) => n === 'paper.webp', max: 120 * KB, label: 'paper.webp ≤120KB' },
  { test: (n) => /^frame-foil\.(svg|webp)$/.test(n), max: 80 * KB, label: 'frame-foil ≤80KB' },
  {
    test: (n) => /^lace-corner-(tl|tr|bl|br)\.(svg|webp)$/.test(n),
    max: 80 * KB,
    label: 'lace-corner-* ≤80KB',
  },
  { test: (n) => /^floral-\d+\.webp$/.test(n), max: 80 * KB, label: 'floral-*.webp ≤80KB' },
  { test: (n) => /^seal\.(svg|webp)$/.test(n), max: 80 * KB, label: 'seal ≤80KB' },
  { test: (n) => /^ribbon\.(svg|webp)$/.test(n), max: 80 * KB, label: 'ribbon ≤80KB' },
  { test: (n) => n === 'preview-card.webp', max: 40 * KB, label: 'preview-card.webp ≤40KB' },
  { test: (n) => n === 'manifest.json', max: 32 * KB, label: 'manifest.json ≤32KB' },
];

const DEFAULT_MAX = 100 * KB;

const ALLOWED_NAME =
  /^(manifest\.json|paper\.webp|frame-foil\.(svg|webp)|lace-corner-(tl|tr|bl|br)\.(svg|webp)|floral-\d+\.webp|seal\.(svg|webp)|ribbon\.(svg|webp)|preview-card\.webp|[a-z0-9]+(?:-[a-z0-9]+)*\.(svg|webp|json))$/;

const SHARED_ALLOWED =
  /^(readme\.md|\.gitkeep|[a-z0-9]+(?:-[a-z0-9]+)*\.(svg|webp|json))$/i;

/** @type {string[]} */
const errors = [];
/** @type {string[]} */
const warnings = [];

function rel(p) {
  return path.relative(root, p);
}

function budgetFor(name) {
  for (const rule of BUDGETS) {
    if (rule.test(name)) return rule.max;
  }
  return DEFAULT_MAX;
}

function walkFiles(dir) {
  if (!fs.existsSync(dir)) return [];
  /** @type {string[]} */
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkFiles(full));
    else if (entry.isFile()) out.push(full);
  }
  return out;
}

function checkDesignFolder(idDir, id) {
  const files = fs.readdirSync(idDir, { withFileTypes: true });
  for (const entry of files) {
    if (entry.isDirectory()) {
      errors.push(`${rel(path.join(idDir, entry.name))}: nested directories are not allowed under a design folder`);
      continue;
    }
    const name = entry.name;
    if (name.startsWith('.')) continue;

    if (!ALLOWED_NAME.test(name)) {
      errors.push(
        `${rel(path.join(idDir, name))}: unexpected filename (use kebab-case WebP/SVG per src/designs/README.md)`,
      );
      continue;
    }

    const full = path.join(idDir, name);
    const size = fs.statSync(full).size;
    const max = budgetFor(name);
    if (size > max) {
      errors.push(
        `${rel(full)}: ${size} bytes exceeds budget ${max} bytes (${Math.round(max / KB)}KB)`,
      );
    }
  }

  const hasFloral = files.some((f) => f.isFile() && /^floral-\d+\.webp$/.test(f.name));
  const hasPreview = files.some((f) => f.isFile() && f.name === 'preview-card.webp');
  if (!hasPreview) {
    warnings.push(`public/designs/${id}/: missing preview-card.webp (studio thumbnail)`);
  }
  // Soft hint only — floral-forward editions enforce this in review once wired.
  if (!hasFloral) {
    warnings.push(
      `public/designs/${id}/: no floral-*.webp yet (required for floral-forward editions at review)`,
    );
  }
}

function checkSharedFolder(sharedDir) {
  if (!fs.existsSync(sharedDir)) return;
  for (const entry of fs.readdirSync(sharedDir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      errors.push(`${rel(path.join(sharedDir, entry.name))}: nested directories not allowed in _shared`);
      continue;
    }
    const name = entry.name;
    if (name === '.gitkeep' || name.toLowerCase() === 'readme.md') continue;
    if (!SHARED_ALLOWED.test(name)) {
      errors.push(`${rel(path.join(sharedDir, name))}: unexpected shared asset name`);
      continue;
    }
    const full = path.join(sharedDir, name);
    const size = fs.statSync(full).size;
    if (size > DEFAULT_MAX) {
      errors.push(`${rel(full)}: ${size} bytes exceeds shared budget ${DEFAULT_MAX} bytes`);
    }
  }
}

/**
 * Collect /designs/<id>/... string literals from theme config modules.
 * Tolerant of Step 1 not having landed yet.
 */
function collectReferencedAssetPaths() {
  /** @type {Set<string>} */
  const refs = new Set();
  if (!fs.existsSync(designsSrc)) return refs;

  for (const entry of fs.readdirSync(designsSrc, { withFileTypes: true })) {
    if (!entry.isFile() || !entry.name.endsWith('.ts')) continue;
    const text = fs.readFileSync(path.join(designsSrc, entry.name), 'utf8');
    const re = /['"`](\/designs\/[a-z0-9_./-]+\.(?:webp|svg|json))['"`]/g;
    let m;
    while ((m = re.exec(text)) !== null) {
      refs.add(m[1]);
    }
  }
  return refs;
}

function main() {
  if (!fs.existsSync(designsPublic)) {
    console.log('check:design-assets — no public/designs/ yet; nothing to lint.');
    process.exit(0);
  }

  checkSharedFolder(path.join(designsPublic, '_shared'));

  const children = fs.readdirSync(designsPublic, { withFileTypes: true });
  let designCount = 0;
  for (const entry of children) {
    if (!entry.isDirectory()) {
      if (!entry.name.startsWith('.')) {
        warnings.push(`public/designs/${entry.name}: unexpected file at designs root (use per-id folders)`);
      }
      continue;
    }
    if (entry.name === '_shared') continue;
    if (!/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/.test(entry.name)) {
      errors.push(`public/designs/${entry.name}/: design id must be kebab-case`);
      continue;
    }
    designCount += 1;
    checkDesignFolder(path.join(designsPublic, entry.name), entry.name);
  }

  const refs = collectReferencedAssetPaths();
  for (const urlPath of refs) {
    const disk = path.join(root, 'public', urlPath.replace(/^\//, ''));
    if (!fs.existsSync(disk)) {
      errors.push(`missing asset referenced in src/designs/: ${urlPath}`);
    }
  }

  for (const w of warnings) console.warn(`warn: ${w}`);
  for (const e of errors) console.error(`error: ${e}`);

  if (errors.length) {
    console.error(
      `\ncheck:design-assets — ${errors.length} error(s), ${warnings.length} warning(s) across ${designCount} design folder(s).`,
    );
    process.exit(1);
  }

  console.log(
    `check:design-assets — ok (${designCount} design folder(s), ${refs.size} config ref(s), ${warnings.length} warning(s)).`,
  );
  process.exit(0);
}

main();
