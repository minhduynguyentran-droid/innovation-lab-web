#!/usr/bin/env node
/*
 * Pre-deploy checks for the Innovation Lab website (static, no build step).
 * Run from the repo root: node scripts/check-site.mjs
 * Exits 1 if any check fails. Used by .github/workflows/pipeline.yml.
 */
import { readdirSync, readFileSync, statSync, existsSync } from 'node:fs';
import { join, relative, dirname, extname } from 'node:path';
import { execFileSync } from 'node:child_process';

const SITE = 'site';
const MAX_FILE = 10 * 1024 * 1024; // CloudFront/Amplify only compress files under 10 MB
const CREDIT = 'Duy Nguyen (Daniel)';
const errors = [];
const fail = (msg) => errors.push(msg);

const walk = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) =>
  e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]);
const files = walk(SITE);
const rel = (f) => relative(SITE, f);

// 1. JavaScript syntax
const js = files.filter((f) => extname(f) === '.js');
for (const f of js) {
  try { execFileSync(process.execPath, ['--check', f], { stdio: 'pipe' }); }
  catch (e) { fail(`JS syntax error in ${rel(f)}:\n${String(e.stderr).trim()}`); }
}

// 2. Local links and assets referenced from HTML exist
const html = files.filter((f) => extname(f) === '.html');
const refRe = /\b(?:src|href|poster)\s*=\s*["']([^"'#]+)["']/gi;
for (const f of html) {
  const text = readFileSync(f, 'utf8');
  for (const [, raw] of text.matchAll(refRe)) {
    if (/^(?:[a-z]+:|\/\/|data:|mailto:|tel:|\$\{)/i.test(raw)) continue; // external, data or templated
    const clean = decodeURI(raw.split('?')[0]);
    if (!clean) continue;
    const target = clean.startsWith('/') ? join(SITE, clean) : join(dirname(f), clean);
    if (!existsSync(target)) fail(`${rel(f)} links to missing file: ${raw}`);
  }
}

// 3. The three model parts join to the size lab-merge.js expects and parse as glTF JSON
const merge = readFileSync(join(SITE, 'lab-merge.js'), 'utf8');
const rawSize = Number((merge.match(/RAW\s*=\s*(\d+)/) || [])[1]);
const parts = ['lab.1.json', 'lab.2.json', 'lab.3.json'].map((p) => readFileSync(join(SITE, p)));
const joined = Buffer.concat(parts);
if (joined.length !== rawSize) fail(`lab.1-3.json join to ${joined.length} bytes but lab-merge.js RAW = ${rawSize}. Re-split the model or update RAW.`);
try { const g = JSON.parse(joined.toString('utf8')); if (!g.asset) fail('Joined lab model has no glTF "asset" field.'); }
catch (e) { fail(`Joined lab model is not valid JSON: ${e.message}`); }

// 4. File size limit for CDN compression
for (const f of files) {
  const s = statSync(f).size;
  if (s >= MAX_FILE) fail(`${rel(f)} is ${(s / 1048576).toFixed(1)} MB; files of 10 MB or more are served uncompressed. Split it.`);
}

// 5. Public-site rule: no prices or money amounts
const money = /\b\d[\d.,]*\s?(?:VND|USD|đ|₫)(?![\w])|\b(?:VND|USD)\s?\d|₫\s?\d|\$\s?\d[\d,]{2,}/;
for (const f of files.filter((x) => ['.html', '.js', '.json', '.txt', '.css'].includes(extname(x)) && !/lab\.\d\.json$/.test(x))) {
  readFileSync(f, 'utf8').split('\n').forEach((line, i) => {
    const m = line.match(money);
    if (m) fail(`${rel(f)}:${i + 1} looks like a price ("${m[0]}"). The public site must not show prices or budgets.`);
  });
}

// 6. Author credit kept on the main pages
for (const p of ['index.html', 'play.html']) {
  if (!readFileSync(join(SITE, p), 'utf8').includes(CREDIT)) fail(`${p} lost the author credit "${CREDIT}".`);
}

console.log(`Checked ${files.length} files (${js.length} JS, ${html.length} HTML).`);
if (errors.length) {
  console.error(`\n${errors.length} problem(s):\n- ` + errors.join('\n- '));
  process.exit(1);
}
console.log('All checks passed.');
