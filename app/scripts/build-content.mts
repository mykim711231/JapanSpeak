// @ts-nocheck
import { mkdirSync, readFileSync, readdirSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const app = fileURLToPath(new URL('..', import.meta.url));
const repo = join(app, '..');
const source = join(repo, 'Doc', 'Markdown');
const out = join(app, 'public', 'data');
mkdirSync(out, { recursive: true });

function section(text, title) {
  const start = text.indexOf(`## ${title}`);
  if (start < 0) return '';
  const rest = text.slice(start + title.length + 3);
  const end = rest.search(/^## /m);
  return end < 0 ? rest : rest.slice(0, end);
}

function verse(ja, kana, ko, id) {
  return { zh: ja, pinyin: kana, ko, chunks: [{ id, zh: ja, pinyin: kana, ko }], words: [], phrases: [] };
}

function parseTurns(block, id) {
  const turns = [];
  const lines = block.split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const m = lines[i].match(/^-\s+\*\*(A|B)\*\*\s+(.+)$/);
    if (!m) continue;
    let kana = '';
    let ko = '';
    for (let j = i + 1; j < Math.min(i + 5, lines.length); j++) {
      const k = lines[j].match(/^\s*-\s*かな:\s*(.+)$/); if (k) kana = k[1].trim();
      const t = lines[j].match(/^\s*-\s*한국어:\s*(.+)$/); if (t) ko = t[1].trim();
    }
    turns.push({ speaker: m[1], verse: verse(m[2].trim(), kana, ko, `${id}_d${turns.length + 1}`) });
  }
  return turns;
}

function parseVocab(block, id) {
  const rows = [];
  const parts = block.split(/^### /m).slice(1);
  for (const part of parts) {
    const [head, ...rest] = part.split(/\r?\n/);
    const term = head.trim();
    if (!term) continue;
    const get = (label) => rest.map((line) => line.match(new RegExp(`^-\\s*${label}\\s*·\\s*(.+)$`))).find(Boolean)?.[1]?.trim() ?? '';
    const kana = get('읽기');
    const pos = get('품사');
    const ko = get('뜻');
    const example = get('예문');
    const translation = get('번역');
    rows.push({ zh: term, pinyin: kana, pos, ko, exZh: example, exPinyin: '', exKo: translation });
  }
  return rows;
}

function parseLesson(file, vol, no) {
  const text = readFileSync(join(source, `vol${vol}`, file), 'utf8');
  const title = text.match(/^#\s*\d+\.\s*(.+?)\s*\((.+?)\)/m);
  const titleJa = title?.[1]?.trim() ?? file;
  const titleKo = title?.[2]?.trim() ?? file;
  const kanaLine = text.match(/^-\s*제목 읽기\s*·\s*(.+)$/m);
  const titleKana = kanaLine?.[1]?.trim() ?? '';
  const id = `v${vol}-${String(no).padStart(2, '0')}`;
  const basicBlock = section(text, '기본 대화');
  const appliedBlock = section(text, '응용 대화');
  const basic = parseTurns(basicBlock, `${id}_b`);
  const applied = parseTurns(appliedBlock, `${id}_a`);
  const goals = section(text, '학습 목표').split(/\r?\n/).filter((line) => /^-/.test(line) && !line.includes('과 ID') && !line.includes('제목 읽기'));
  const situation = goals.map((line) => line.replace(/^-\s*/, '').trim()).filter(Boolean);
  const vocab = parseVocab(section(text, '주요 단어와 표현'), id);
  const notes = section(text, '실제 회화 노트').split(/\r?\n/).filter((line) => /^-/.test(line)).map((line) => ({ text: line.replace(/^-\s*/, '').trim(), readings: [] }));
  const tasks = [];
  return {
    id, vol, no, level: Math.ceil(vol / 2),
    titleZh: titleJa, titlePinyin: titleKana, titleKo,
    situation,
    text: basic,
    vocab,
    related: [],
    patterns: [],
    tasks,
    notes,
    traps: [],
    grammar: [],
    dialogs: [
      ...(basic.length ? [{ title: '기본 대화', turns: basic }] : []),
      ...(applied.length ? [{ title: '응용 대화', turns: applied }] : []),
    ],
  };
}

const lessons = [];
for (let vol = 1; vol <= 8; vol++) {
  const dir = join(source, `vol${vol}`);
  if (!existsSync(dir)) continue;
  const files = readdirSync(dir).filter((file) => file.endsWith('.md')).sort();
  for (const [index, file] of files.entries()) lessons.push(parseLesson(file, vol, index + 1));
  writeFileSync(join(out, `lessons-vol${vol}.json`), JSON.stringify(lessons.filter((lesson) => lesson.vol === vol)));
}
for (let vol = 1; vol <= 8; vol++) if (!existsSync(join(out, `lessons-vol${vol}.json`))) writeFileSync(join(out, `lessons-vol${vol}.json`), '[]');
const meta = lessons.map(({ id, vol, no, level, titleZh, titlePinyin, titleKo }) => ({ id, vol, no, level, titleZh, titlePinyin, titleKo }));
writeFileSync(join(out, 'lessons-meta.json'), JSON.stringify(meta));
for (const file of ['ja-tts-manifest.json', 'ko-tts-manifest.json']) if (!existsSync(join(out, file))) writeFileSync(join(out, file), '{}');
if (!existsSync(join(out, 'word-dict.json'))) writeFileSync(join(out, 'word-dict.json'), '{}');
console.log(`JapanSpeak: ${lessons.length} lesson(s), ${meta.length} meta`);
