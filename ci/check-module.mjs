/* מחלץ את מודול ה־ES המוטמע ב־index.html ובודק את התחביר שלו (node --check). */
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const m = html.match(/<script type="module">([\s\S]*?)<\/script>/);
if (!m) {
  console.error('check-module: no <script type="module"> found in index.html');
  process.exit(1);
}
const dir = mkdtempSync(join(tmpdir(), 'pt-mod-'));
const file = join(dir, 'module.mjs');
writeFileSync(file, m[1]);
execFileSync(process.execPath, ['--check', file], { stdio: 'inherit' });
console.log('check-module: embedded ES module syntax OK (' + m[1].length + ' chars)');
