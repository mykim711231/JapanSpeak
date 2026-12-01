// @ts-nocheck
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const app = fileURLToPath(new URL('..', import.meta.url));
const data = join(app, 'public', 'data');
const tts = join(app, 'public', 'tts');
const strict = process.argv.includes('--strict');
let bad = 0;

const allLessons = [];
for (let index = 1; index <= 8; index += 1) {
  const file = join(data, `lessons-vol${index}.json`);
  if (existsSync(file)) allLessons.push(...JSON.parse(readFileSync(file, 'utf8')));
}
const normalize = (value) => String(value ?? '').replace(/\s+/g, ' ').trim();
const texts = { ja: new Set(), ko: new Set(), 'ja-b': new Set() };
const wordbook = JSON.parse(readFileSync(join(data, 'wordbook.json'), 'utf8'));
for (const word of wordbook.major ?? []) texts.ja.add(normalize(word.term));
for (const lesson of allLessons) {
  for (const verse of lesson.text ?? []) { texts.ja.add(normalize(verse.zh)); texts.ko.add(normalize(verse.ko)); }
  for (const dialog of lesson.dialogs ?? []) for (const turn of dialog.turns ?? []) {
    texts.ja.add(normalize(turn.verse.zh)); texts.ko.add(normalize(turn.verse.ko));
    if (turn.speaker === 'B') texts['ja-b'].add(normalize(turn.verse.zh));
  }
  for (const word of lesson.vocab ?? []) {
    texts.ja.add(normalize(word.zh)); texts.ko.add(normalize(word.ko));
    texts.ja.add(normalize(word.exZh)); texts.ko.add(normalize(word.exKo));
  }
  for (const pattern of lesson.patterns ?? []) for (const example of pattern.examples ?? []) {
    texts.ja.add(normalize(example.zh)); texts.ko.add(normalize(example.ko));
  }
}

for (const lang of ['ja', 'ko', 'ja-b']) {
  const manifestPath = join(data, `${lang}-tts-manifest.json`);
  if (!existsSync(manifestPath)) {
    console.log(`${lang}: manifest missing (${manifestPath})`);
    bad += texts[lang].size;
    continue;
  }
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
  const expected = [...texts[lang]].filter(Boolean);
  const missing = expected.filter((text) => !manifest[text]);
  const broken = Object.entries(manifest).filter(([, file]) =>
    !existsSync(join(tts, file)) || statSync(join(tts, file)).size < 500);
  console.log(`${lang}: manifest=${Object.keys(manifest).length}/${expected.length} missing=${missing.length}`);
  if (broken.length) {
    bad += broken.length;
    console.log('broken:', broken.slice(0, 5));
  }
  if (strict && missing.length) {
    bad += missing.length;
    console.log('missing:', missing.slice(0, 5));
  }
}
process.exit(bad ? 1 : 0);
