#!/usr/bin/env node
/* Workspace checks for the english-learning teaching repo.
 * Usage: node scripts/check.mjs  (or ./scripts/check.sh)
 * Exits non-zero with one line per failure. Checks:
 *   1. Every <script type="application/json" id="X"> parses and has items.
 *   2. Every data-quiz="X" div has a matching script; lessonIds are unique
 *      (duplicate ids would collide in localStorage).
 *   3. Every internal href/src in lessons/ and reference/ resolves on disk.
 */
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import process from 'node:process';

const roots = ['lessons', 'reference'];
const failures = [];
const fail = (file, msg) => failures.push(`${file}: ${msg}`);

const htmlFiles = [];
for (const root of roots) {
  let entries;
  try { entries = readdirSync(root); }
  catch { failures.push(`${root}: directory missing`); continue; }
  for (const name of entries.filter(n => n.endsWith('.html'))) htmlFiles.push(join(root, name));
}

const scriptRe = /<script type="application\/json" id="([^"]+)">([\s\S]*?)<\/script>/g;
const lessonIds = new Map(); // lessonId -> file that already used it

for (const file of htmlFiles) {
  const html = readFileSync(file, 'utf8');

  // Quiz JSON blocks: parse, register lessonId
  const ids = new Map();
  scriptRe.lastIndex = 0;
  let m;
  while ((m = scriptRe.exec(html)) !== null) {
    const id = m[1];
    if (ids.has(id)) fail(file, `duplicate quiz script id "${id}"`);
    ids.set(id, m[2]);
    let data;
    try { data = JSON.parse(m[2]); }
    catch (e) { fail(file, `quiz script "${id}" is not valid JSON: ${e.message}`); continue; }
    if (!Array.isArray(data.items) || data.items.length === 0) {
      fail(file, `quiz script "${id}" has no items`);
      continue;
    }
    const lid = data.lessonId;
    if (!lid) { fail(file, `quiz script "${id}" has no lessonId`); continue; }
    if (lessonIds.has(lid)) fail(file, `lessonId "${lid}" is also used by ${lessonIds.get(lid)}`);
    else lessonIds.set(lid, file);
  }

  // data-quiz divs must pair with a script of the same id
  for (const q of html.matchAll(/data-quiz="([^"]+)"/g)) {
    if (!ids.has(q[1])) fail(file, `data-quiz "${q[1]}" has no matching JSON script`);
  }

  // Internal links must resolve
  for (const a of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
    let target = a[1].trim();
    if (!target || /^[a-z]+:/i.test(target) || target.startsWith('#') || target.startsWith('//')) continue;
    target = target.split('#')[0];
    if (!target) continue;
    if (!existsSync(resolve(dirname(file), target))) fail(file, `broken link: ${target}`);
  }
}

if (failures.length) {
  for (const f of failures) console.error(`FAIL ${f}`);
  process.exit(1);
}
console.log(`OK: ${htmlFiles.length} html files, ${lessonIds.size} quiz blocks, all links resolved`);
