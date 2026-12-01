// @ts-nocheck
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { MsEdgeTTS, OUTPUT_FORMAT } from 'msedge-tts';

const app = fileURLToPath(new URL('..', import.meta.url));
const dataDir = join(app, 'public', 'data');
const ttsDir = join(app, 'public', 'tts');
mkdirSync(ttsDir, { recursive: true });

const args = process.argv.slice(2);
const readArg = (name) => {
  const index = args.indexOf(name);
  return index >= 0 ? Number(args[index + 1]) : 0;
};
const vol = readArg('--vol');
const from = readArg('--from');
const to = readArg('--to');
const concurrency = Math.max(1, readArg('--concurrency') || 4);
const dryRun = args.includes('--dry-run');
const dictionaryOnly = args.includes('--dictionary');
const bOnly = args.includes('--b');

const allLessons = [];
for (let index = 1; index <= 8; index += 1) {
  const file = join(dataDir, `lessons-vol${index}.json`);
  if (existsSync(file)) allLessons.push(...JSON.parse(readFileSync(file, 'utf8')));
}
const lessons = dictionaryOnly ? [] : allLessons.filter((lesson) =>
  (!vol || lesson.vol === vol) && (!from || lesson.no >= from) && (!to || lesson.no <= to));
if (!lessons.length && !dictionaryOnly) {
  console.error('no lessons selected');
  process.exit(1);
}
console.log(dictionaryOnly ? 'selected: dictionary' : `selected: ${lessons.map((lesson) => lesson.id).join(', ')}`);

const normalize = (value) => String(value ?? '').replace(/\s+/g, ' ').trim();
const hash = (lang, text) => createHash('sha1').update(lang + ':' + normalize(text)).digest('hex').slice(0, 12);
const ja = new Set();
const ko = new Set();
const jaB = new Set();
const add = (set, value) => { const text = normalize(value); if (text) set.add(text); };

for (const lesson of lessons) {
  for (const verse of lesson.text ?? []) { add(ja, verse.zh); add(ko, verse.ko); }
  for (const dialog of lesson.dialogs ?? []) for (const turn of dialog.turns ?? []) {
    add(ja, turn.verse.zh); add(ko, turn.verse.ko);
    if (turn.speaker === 'B') add(jaB, turn.verse.zh);
  }
  for (const word of lesson.vocab ?? []) {
    add(ja, word.zh); add(ko, word.ko); add(ja, word.exZh); add(ko, word.exKo);
  }
  for (const pattern of lesson.patterns ?? []) for (const example of pattern.examples ?? []) {
    add(ja, example.zh); add(ko, example.ko);
  }
}
const wordbookPath = join(dataDir, 'wordbook.json');
if (existsSync(wordbookPath)) {
  const wordbook = JSON.parse(readFileSync(wordbookPath, 'utf8'));
  for (const word of wordbook.major ?? []) add(ja, word.term);
}

const manifests = {
  ja: { texts: [...ja], voice: 'ja-JP-NanamiNeural', file: 'ja-tts-manifest.json', hashKey: 'ja' },
  ko: { texts: [...ko], voice: 'ko-KR-SunHiNeural', file: 'ko-tts-manifest.json', hashKey: 'ko' },
  'ja-b': { texts: [...jaB], voice: 'ja-JP-KeitaNeural', file: 'ja-b-tts-manifest.json', hashKey: 'b:ja-b-1' },
};
const selected = bOnly ? ['ja-b'] : Object.keys(manifests);
let synthesized = 0;
let failed = 0;
if (dryRun) {
  console.log(`dry-run: ja=${ja.size} ko=${ko.size} ja-b=${jaB.size} texts, concurrency=${concurrency}`);
  process.exit(0);
}

async function runLanguage(lang, info) {
  const manifestPath = join(dataDir, info.file);
  const manifest = existsSync(manifestPath) ? JSON.parse(readFileSync(manifestPath, 'utf8')) : {};
  const hashKey = info.hashKey ?? lang;
  const todo = [];
  for (const text of info.texts) {
    const file = `${hash(hashKey, text)}.mp3`;
    if (manifest[text] && existsSync(join(ttsDir, file))) continue;
    if (existsSync(join(ttsDir, file))) {
      manifest[text] = file;
      continue;
    }
    todo.push(text);
  }
  console.log(`${lang}: texts=${info.texts.length} todo=${todo.length} workers=${Math.min(concurrency, todo.length)}`);
  if (!todo.length) {
    writeFileSync(manifestPath, JSON.stringify(manifest));
    return;
  }

  let cursor = 0;
  let dirty = 0;
  const save = (force = false) => {
    if (!force && dirty < 10) return;
    writeFileSync(manifestPath, JSON.stringify(manifest));
    dirty = 0;
  };

  async function worker() {
    const tts = new MsEdgeTTS();
    await tts.setMetadata(info.voice, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3);
    try {
      while (true) {
        const index = cursor++;
        if (index >= todo.length) break;
        const text = todo[index];
        try {
          let chunks = [];
          for (let attempt = 0; attempt < 3 && !chunks.length; attempt += 1) {
            if (attempt) await new Promise((resolve) => setTimeout(resolve, 500 * attempt));
            const { audioStream } = tts.toStream(text);
            chunks = await new Promise((resolve, reject) => {
              const parts = [];
              audioStream.on('data', (chunk) => parts.push(chunk));
              audioStream.on('error', reject);
              audioStream.on('close', () => resolve(parts));
            }).catch(() => []);
          }
          if (!chunks.length) throw new Error('empty audio');
          const file = `${hash(hashKey, text)}.mp3`;
          writeFileSync(join(ttsDir, file), Buffer.concat(chunks));
          manifest[text] = file;
          synthesized += 1;
          dirty += 1;
          save();
          if (synthesized % 50 === 0) console.log(`progress: synthesized=${synthesized} failed=${failed}`);
        } catch (error) {
          console.warn(`failed: ${text} (${error.message})`);
          failed += 1;
        }
      }
    } finally {
      tts.close();
    }
  }

  const workerCount = Math.min(concurrency, todo.length);
  await Promise.all(Array.from({ length: workerCount }, () =>
    worker().catch((error) => { console.error(`worker failed: ${error.message}`); failed += 1; })));
  save(true);
}

await Promise.all(selected.map((lang) => runLanguage(lang, manifests[lang])));
console.log(`synthesized=${synthesized} failed=${failed}`);
if (failed) process.exit(1);
