import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const app = fileURLToPath(new URL('..', import.meta.url));
const repo = join(app, '..');
const dictDir = join(repo, 'Doc', 'Dictionary');
const out = join(app, 'public', 'data', 'md-words.json');

type MdWord = {
  term: string;
  reading: string;
  pos: string;
  ko: string;
  example: string;
  exampleKo: string;
  lessonId: string;
  vol: number;
  no: number;
  theme: string;
  senses: string[];
  notes: string[];
  etymology?: string;
  source: 'related';
};

const words = new Map<string, MdWord>();
for (const file of readdirSync(dictDir).filter((name) => /^dict-.*\.md$/.test(name)).sort()) {
  let current: MdWord | null = null;
  for (const line of readFileSync(join(dictDir, file), 'utf8').replace(/\r\n/g, '\n').split('\n')) {
    const heading = line.match(/^###\s+(.+?)\s*$/);
    if (heading) {
      const body = heading[1].trim();
      const bar = body.indexOf('|');
      const cut = bar >= 0 ? bar : body.indexOf(' ');
      const term = cut >= 0 ? body.slice(0, cut).trim() : body;
      const reading = cut >= 0 ? body.slice(cut + 1).trim() : '';
      current = words.get(term) ?? {
        term, reading, pos: '', ko: '', example: '', exampleKo: '',
        lessonId: '', vol: 0, no: 0, theme: '공통', senses: [], notes: [], source: 'related',
      };
      if (!current.reading && reading) current.reading = reading;
      words.set(term, current);
      continue;
    }
    if (!current) continue;
    const source = line.match(/^-\s*출처\s*[:：]\s*(.+)$/);
    if (source) {
      const first = source[1].split(',')[0].trim();
      const match = first.match(/^v(\d+)-(\d+)/);
      if (match) {
        current.lessonId = first;
        current.vol = Number(match[1]);
        current.no = Number(match[2]);
      }
      continue;
    }
    const note = line.match(/^-\s*(한자|활용|원어|문법|유래|뉘앙스|어원)\s*[:：]\s*(.+)$/);
    if (note) {
      current.notes.push(`${note[1]}: ${note[2].trim()}`);
      continue;
    }
    const sense = line.match(/^\d+\.\s+(.+)$/);
    if (!sense) continue;
    const raw = sense[1].trim();
    const pos = raw.match(/^\[([^\]]+)\]\s*(.*)$/);
    if (pos) {
      if (!current.pos) current.pos = pos[1];
      if (pos[2]) current.senses.push(pos[2].trim());
    } else if (raw) {
      current.senses.push(raw);
    }
  }
}
for (const word of words.values()) {
  word.etymology = word.notes.join(' · ');
  word.ko = word.senses[0] ?? '';
  if (!word.ko) words.delete(word.term);
}
const values = [...words.values()].filter((word) => word.term && word.ko);
writeFileSync(out, JSON.stringify(values), 'utf8');
console.log(`md-words: ${values.length}`);

