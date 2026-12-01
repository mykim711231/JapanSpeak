// JapanSpeak: Doc/Dictionary(dict-*.md) 단일 원본 커버리지 게이트 (kuromoji 辞書形 기준).
// 사용: node scripts/verify-dict.mjs [--strict]
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import kuromoji from 'kuromoji';

const here = dirname(fileURLToPath(import.meta.url));
const APP = join(here, '..');
const ROOT = join(APP, '..');
const DIR = join(ROOT, 'Doc', 'Dictionary');
const DATA = join(APP, 'public', 'data');
const strict = process.argv.includes('--strict');

const heads = new Set();
const readings = new Set();
const kataToHira = (s) => String(s ?? '').replace(/[\u30a1-\u30f6]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0x60));
for (const f of readdirSync(DIR).filter((n) => /^dict-.*\.md$/.test(n))) {
  for (const line of readFileSync(join(DIR, f), 'utf8').replace(/\r\n/g, '\n').split('\n')) {
    const m = line.match(/^###\s+(.+)$/);
    if (!m) continue;
    const head = m[1].trim(); const bar = head.indexOf('|');
    heads.add((bar >= 0 ? head.slice(0, bar) : head).trim());
    const reading = (bar >= 0 ? head.slice(bar + 1) : '').trim();
    if (reading) readings.add(kataToHira(reading));

  }
}
const exceptionsPath = join(DIR, 'dict-exceptions.json');
const EXCLUDE = existsSync(exceptionsPath) ? (JSON.parse(readFileSync(exceptionsPath, 'utf8')).exclude ?? {}) : {};

const tokenizer = await new Promise((resolve, reject) => {
  kuromoji.builder({ dicPath: join(APP, 'node_modules', 'kuromoji', 'dict') }).build((e, v) => e ? reject(e) : resolve(v));
});
const tokens = new Map();
const add = (text, ex) => {
  if (!text) return;
  for (const t of tokenizer.tokenize(String(text))) {
    if (!['名詞', '動詞', '形容詞', '副詞'].includes(t.pos)) continue;
    if (t.pos === '名詞' && t.pos_detail_1 === '固有名詞') continue;
    const base = t.basic_form && t.basic_form !== '*' ? t.basic_form : t.surface_form;
    if (!base || EXCLUDE[base]) continue;
    if (!/[\u3040-\u30ff\u4e00-\u9fff]/.test(base)) continue;
    if (base.length === 1 && !/[\u4e00-\u9fff]/.test(base)) continue;
    if (!tokens.has(base)) tokens.set(base, { reading: t.reading ?? '', pos: t.pos, ex });
  }
};
for (let v = 1; v <= 8; v++) {
  let lessons; try { lessons = JSON.parse(readFileSync(join(DATA, `lessons-vol${v}.json`), 'utf8')); } catch { continue; }
  for (const l of lessons) {
    for (const x of l.text ?? []) add(x.zh, l.id);
    for (const d of l.dialogs ?? []) for (const t of d.turns ?? []) add(t.verse.zh, l.id);
    for (const w of l.vocab ?? []) { add(w.zh, l.id); add(w.exZh, l.id); }
    for (const p of l.patterns ?? []) for (const e of p.examples ?? []) add(e.zh, l.id);
    for (const item of l.practice?.listening ?? []) { add(item.prompt, l.id); add(item.example, l.id); }
  }
}
const missing = [...tokens.entries()].filter(([w]) => !heads.has(w));
console.log(`dict heads=${heads.size} base forms=${tokens.size} missing=${missing.length}`);
for (const [w, m] of missing.slice(0, 100)) console.log(`  ${w}\t${m.reading}\t${m.pos}\t${m.ex}`);
if (strict && missing.length) process.exitCode = 1;
