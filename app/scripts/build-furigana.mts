// @ts-nocheck
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import kuromoji from 'kuromoji';

const app = fileURLToPath(new URL('..', import.meta.url));
const dataDir = join(app, 'public', 'data');
const outFile = join(dataDir, 'furigana.json');

const kataToHira = (value) => String(value ?? '').replace(/[\u30a1-\u30f6]/g, (ch) =>
  String.fromCharCode(ch.charCodeAt(0) - 0x60));

const tokenizer = await new Promise((resolve, reject) => {
  kuromoji.builder({ dicPath: join(app, 'node_modules', 'kuromoji', 'dict') }).build((error, value) => {
    if (error) reject(error);
    else resolve(value);
  });
});

const texts = new Set();
for (let vol = 1; vol <= 8; vol += 1) {
  const file = join(dataDir, `lessons-vol${vol}.json`);
  if (!existsSync(file)) continue;
  for (const lesson of JSON.parse(readFileSync(file, 'utf8'))) {
    for (const verse of lesson.text ?? []) texts.add(verse.zh);
    for (const verse of lesson.dialogs?.flatMap((dialog) => dialog.turns.map((turn) => turn.verse)) ?? []) texts.add(verse.zh);
    for (const word of lesson.vocab ?? []) { texts.add(word.zh); texts.add(word.exZh); }
    for (const pattern of lesson.patterns ?? []) for (const example of pattern.examples ?? []) texts.add(example.zh);
    for (const line of lesson.notes ?? []) texts.add(line.text);
    for (const item of lesson.practice?.listening ?? []) { texts.add(item.prompt); texts.add(item.example); }
  }
}
const wordbookPath = join(dataDir, 'wordbook.json');
if (existsSync(wordbookPath)) {
  const wordbook = JSON.parse(readFileSync(wordbookPath, 'utf8'));
  for (const word of wordbook.major ?? []) texts.add(word.term);
}
texts.delete('');
texts.delete(undefined);

const output = {};
let skipped = 0;
for (const text of texts) {
  const tokens = tokenizer.tokenize(text).map((token) => ({
    s: token.surface_form,
    r: kataToHira(token.reading && token.reading !== '*' ? token.reading : ''),
    b: token.basic_form && token.basic_form !== '*' ? token.basic_form : token.surface_form,
    p: token.pos,
  }));
  if (tokens.map((token) => token.s).join('') !== text) {
    skipped += 1;
    continue;
  }
  output[text] = tokens;
}

writeFileSync(outFile, JSON.stringify(output));
console.log(`furigana: ${Object.keys(output).length} texts, ${skipped} skipped`);
