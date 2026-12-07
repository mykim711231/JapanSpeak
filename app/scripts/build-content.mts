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

function parseDialogues(block, id, fallbackTitle, group) {
  const parts = block.split(/^### /m);
  if (parts.length <= 1) {
    const turns = parseTurns(block, id);
    return turns.length ? [{ title: fallbackTitle, group, turns }] : [];
  }
  const dialogues = [];
  const pre = parseTurns(parts[0] ?? '', id);
  if (pre.length) dialogues.push({ title: fallbackTitle, group, turns: pre });
  for (const part of parts.slice(1)) {
    const lines = part.split(/\r?\n/);
    const title = (lines.shift() ?? '').trim();
    const turns = parseTurns(lines.join('\n'), `${id}${dialogues.length + 1}`);
    if (turns.length) dialogues.push({ title: title || fallbackTitle, group, turns });
  }
  return dialogues;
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

function parseKeyPhrases(block, id) {
  const groups = [];
  const parts = block.split(/^### /m).slice(1);
  for (const part of parts) {
    const lines = part.split(/\r?\n/);
    const title = (lines.shift() ?? '').trim();
    if (!title) continue;
    const examples = [];
    for (let i = 0; i < lines.length; i++) {
      const match = lines[i].match(/^-\s+(.+)$/);
      if (!match) continue;
      const raw = match[1].trim();
      const chunks = raw.split(/\s+\/\s+/);
      const ja = chunks[0]?.trim() ?? '';
      const kana = chunks.length > 1 ? chunks.slice(1).join(' / ').trim() : '';
      let ko = '';
      for (let j = i + 1; j < lines.length; j++) {
        if (/^-\s+/.test(lines[j])) break;
        const translation = lines[j].match(/^\s+-\s*한국어\s*[·:]\s*(.+)$/);
        if (translation) { ko = translation[1].trim(); break; }
      }
      if (ja) examples.push(verse(ja, kana, ko, `${id}_p${groups.length}_${examples.length}`));
    }
    if (examples.length) groups.push({ title, meaning: '', examples });
  }
  return groups;
}

function parseReview(block) {
  const questions = [];
  let answers = '';
  let current = null;
  for (const line of block.split(/\r?\n/)) {
    const question = line.match(/^\d+\.\s*(.+)$/);
    if (question) {
      current = { text: question[1].trim(), options: [] };
      questions.push(current);
      continue;
    }
    const option = line.match(/^\s+-\s*([A-D])\.\s*(.+)$/);
    if (option && current) current.options.push(`${option[1]}. ${option[2].trim()}`);
    const answer = line.match(/^정답\s*:\s*(.+)$/);
    if (answer) answers = answer[1].trim();
  }
  return { questions, answers };
}

function parseListeningPractice(block) {
  const groups = [];
  for (const part of block.split(/^### /m).slice(1)) {
    const lines = part.split(/\r?\n/);
    const title = (lines.shift() ?? '').trim();
    if (!title) continue;
    const field = (label) => lines.map((line) => line.match(new RegExp(`^-\\s*${label}\\s*·\\s*(.+)$`))).find(Boolean)?.[1]?.trim() ?? '';
    groups.push({
      title,
      prompt: field('상대 음성'),
      hint: field('힌트'),
      example: field('예시 답변'),
      check: field('확인'),
    });
  }
  return groups;
}

const topicExtrasSource = existsSync(join(repo, 'Doc', 'Dictionary', 'topic-extras.json'))
  ? JSON.parse(readFileSync(join(repo, 'Doc', 'Dictionary', 'topic-extras.json'), 'utf8'))
  : {};

const approvedExamplesPath = join(repo, 'Doc', 'Dictionary', 'approved-examples.json');
const approvedExamplesSource = existsSync(approvedExamplesPath)
  ? JSON.parse(readFileSync(approvedExamplesPath, 'utf8'))
  : { entries: [] };
const approvedExamples = new Map();
for (const entry of approvedExamplesSource.entries ?? []) {
  const term = String(entry.entryId ?? entry.term ?? '').trim();
  if (!term || !entry.text || !entry.ko) continue;
  approvedExamples.set(term, entry);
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
  const basicDialogs = parseDialogues(basicBlock, `${id}_b`, '기본 대화', 'basic');
  const appliedDialogs = parseDialogues(appliedBlock, `${id}_a`, '응용 대화', 'applied');
  const goals = section(text, '학습 목표').split(/\r?\n/).filter((line) => /^-/.test(line) && !line.includes('과 ID') && !line.includes('제목 읽기'));
  const situation = goals.map((line) => line.replace(/^-\s*/, '').trim()).filter(Boolean);
  const vocab = parseVocab(section(text, '주요 단어와 표현'), id);
  const topicWords = (topicExtrasSource[id] ?? []).map((word, index) => verse(word.term, word.reading ?? '', word.ko ?? '', `${id}_t${index}`));
  const patterns = parseKeyPhrases(section(text, '핵심 문장'), id);
  const review = parseReview(section(text, '복습'));
  const listeningPractice = parseListeningPractice(section(text, '듣고 답하기'));
  const tasks = [];
  return {
    id, vol, no, level: Math.ceil(vol / 2),
    titleZh: titleJa, titlePinyin: titleKana, titleKo,
    situation,
    text: basicDialogs[0]?.turns ?? [],
    vocab,
    related: [],
    topicWords,
    patterns,
    practice: { ...review, listening: listeningPractice },
    tasks,
    traps: [],
    grammar: [],
    dialogs: [
      ...basicDialogs,
      ...appliedDialogs,
    ],
  };
}

const POS_LABELS = {
  '문장': '표현', '인사': '감탄사', '감탄': '감탄사', '부사구': '부사',
  '연체형': '동사', '관형사': '연체사', '형용동사': 'な형용사',
  '명사·형용동사': '명사·な형용사', '명사·형용사': '명사·な형용사',
};
const POS_TERMS = {
  '便利': 'な형용사', '好き': 'な형용사', '必要': 'な형용사', '迷惑': 'な형용사',
  '可能': 'な형용사', '不明': 'な형용사', '静か': 'な형용사', '元気': 'な형용사',
  '苦手': 'な형용사', '必須': 'な형용사', '不良': 'な형용사', '不具合': 'な형용사',
  '率直': 'な형용사', '未定': 'な형용사', '無駄': 'な형용사',
  'はじめまして': '감탄사', 'もしもし': '감탄사', '主': '명사', '同じ': '연체사',
  '拝見': '명사', '別途': '부사', '一方': '접속사',
  '大丈夫': 'な형용사', '得意': 'な형용사', '無理': '명사·な형용사', '不安': '명사·な형용사',
  '順調': '명사·な형용사', '早急': '명사·な형용사', 'にぎやか': 'な형용사', '不便': 'な형용사',
  '下手': 'な형용사', '夢中': '명사·な형용사', '無事': '명사·な형용사', 'だめ': 'な형용사',
  '新鮮': 'な형용사', '緊急': '명사·な형용사', 'いかが': 'な형용사', '確か': '명사·な형용사',
  '嫌い': 'な형용사', '手頃': 'な형용사',
};
const normalizePos = (word) => POS_TERMS[word.term] ?? POS_LABELS[word.pos] ?? word.pos;

const lessons = [];
for (let vol = 1; vol <= 8; vol++) {
  const dir = join(source, `vol${vol}`);
  if (!existsSync(dir)) continue;
  const files = readdirSync(dir).filter((file) => file.endsWith('.md')).sort();
  for (const [index, file] of files.entries()) {
    const lesson = parseLesson(file, vol, index + 1);
    for (const word of lesson.vocab ?? []) word.pos = normalizePos({ term: word.zh, pos: word.pos });
    lessons.push(lesson);
  }
  writeFileSync(join(out, `lessons-vol${vol}.json`), JSON.stringify(lessons.filter((lesson) => lesson.vol === vol)));
}
for (let vol = 1; vol <= 8; vol++) if (!existsSync(join(out, `lessons-vol${vol}.json`))) writeFileSync(join(out, `lessons-vol${vol}.json`), '[]');
const meta = lessons.map(({ id, vol, no, level, titleZh, titlePinyin, titleKo }) => ({ id, vol, no, level, titleZh, titlePinyin, titleKo }));
writeFileSync(join(out, 'lessons-meta.json'), JSON.stringify(meta));
const expressionIndex = lessons.map((lesson) => ({
  id: lesson.id,
  vol: lesson.vol,
  no: lesson.no,
  titleKo: lesson.titleKo,
  titleZh: lesson.titleZh,
  titlePinyin: lesson.titlePinyin,
  keywords: lesson.situation.join(' '),
  goal: lesson.situation.join(' '),
  expressions: [
    ...(lesson.dialogs ?? []).flatMap((dialog) => dialog.turns.map((turn, index) => ({
      kind: dialog.group === 'applied' || dialog.title.includes('응용') ? 'applied' : 'basic',
      index,
      zh: turn.verse.zh,
      reading: turn.verse.pinyin,
      ko: turn.verse.ko,
    }))),
    ...(lesson.patterns ?? []).flatMap((group) => group.examples.map((verse, index) => ({
      kind: group.title.includes('필수') ? 'required' : 'expanded',
      index,
      zh: verse.zh,
      reading: verse.pinyin,
      ko: verse.ko,
    }))),
    ...(lesson.vocab ?? []).map((word, index) => ({
      kind: 'vocab',
      index,
      zh: word.zh,
      reading: word.pinyin,
      ko: word.ko,
    })),
  ],
}));
writeFileSync(join(out, 'expression-index.json'), JSON.stringify(expressionIndex));
const topics = lessons.map((lesson) => ({
  id: lesson.id,
  vol: lesson.vol,
  no: lesson.no,
  titleJa: lesson.titleZh,
  titleKo: lesson.titleKo,
  words: lesson.vocab.map((word) => ({
    term: word.zh,
    reading: word.pinyin,
    pos: word.pos,
    ko: word.ko,
    example: word.exZh ?? '',
    exampleKo: word.exKo ?? '',
    lessonId: lesson.id,
    vol: lesson.vol,
    no: lesson.no,
    theme: lesson.titleKo,
    source: 'lesson',
    senses: [word.ko],
    aliases: [],
  })),
}));
const topicExtrasPath = join(repo, 'Doc', 'Dictionary', 'topic-extras.json');
const topicExtras = existsSync(topicExtrasPath) ? JSON.parse(readFileSync(topicExtrasPath, 'utf8')) : {};
for (const topic of topics) {
  const existing = new Set(topic.words.map((word) => word.term));
  for (const extra of topicExtras[topic.id] ?? []) {
    const term = String(extra.term ?? '').trim();
    if (!term || existing.has(term)) continue;
    existing.add(term);
    topic.words.push({
      term,
      reading: extra.reading ?? '',
      pos: extra.pos ?? '',
      ko: extra.ko ?? '',
      example: '',
      exampleKo: '',
      lessonId: topic.id,
      vol: topic.vol,
      no: topic.no,
      theme: topic.titleKo,
      source: 'related',
      senses: [extra.ko ?? ''],
      aliases: [],
    });
  }
}
const topicGroupsPath = join(repo, 'Doc', 'Dictionary', 'topic-groups.json');
const topicGroups = existsSync(topicGroupsPath) ? JSON.parse(readFileSync(topicGroupsPath, 'utf8')) : {};
const topicThemesPath = join(repo, 'Doc', 'Dictionary', 'topic-themes.json');
const topicThemes = existsSync(topicThemesPath) ? JSON.parse(readFileSync(topicThemesPath, 'utf8')) : {};
const groupKindOf = (group) => {
  if (group.kind) return group.kind;
  const title = String(group.title ?? '');
  if (/뉘앙스|차이/.test(title)) return 'nuance';
  if (/유의/.test(title)) return 'synonym';
  if (/반의/.test(title)) return 'antonym';
  if (/연관|파생|어족/.test(title)) return 'related';
  if (/혼동/.test(title)) return 'confusable';
  if (/시간|날짜|장소|음식|감정/.test(title)) return 'meaning';
  return 'situation';
};
for (const topic of topics) {
  topic.themeKo = topicThemes[topic.id] ?? '';
  const byTerm = new Map(topic.words.map((word) => [word.term, word]));
  const groups = (topicGroups[topic.id] ?? []).map((group) => ({
    title: group.title ?? '함께 외울 확장 단어',
    kind: groupKindOf(group),
    description: group.description ?? `${group.title ?? '이 주제'}에서 함께 익히는 단어`,
    sourceSubSituationId: group.sourceSubSituationId,
    scope: group.scope === 'series' ? 'series' : 'lesson',
    ...(group.examples && { showExamples: true }),
    words: (group.terms ?? []).map((term) => byTerm.get(term))
      .filter((word) => word && (word.source === 'related' || group.includeLessonWords))
      .map((word) => {
        const example = group.examples?.[word.term];
        const nuance = group.nuances?.[word.term];
        return example || nuance ? { ...word, ...example, ...(nuance && { nuance }) } : word;
      }),
  })).filter((group) => group.words.length > 0);
  const grouped = new Set(groups.flatMap((group) => group.words.map((word) => word.term)));
  const missing = topic.words.filter((word) => word.source === 'related' && !grouped.has(word.term));
  if (missing.length) groups.push({ title: '추가 표현', kind: 'related', description: '묶음에 들지 않은 확장 단어', scope: 'lesson', words: missing });
  topic.groups = groups.length ? groups : [{ title: '함께 외울 확장 단어', kind: 'situation', description: '이 주제에서 함께 익히는 단어', scope: 'lesson', words: topic.words.filter((word) => word.source === 'related') }];
}
const wordMap = new Map();
for (const topic of topics) for (const word of topic.words) {
  const key = word.term;
  const current = wordMap.get(key);
  if (current) {
    current.count += 1;
    if (!current.lessonIds.includes(word.lessonId)) current.lessonIds.push(word.lessonId);
  } else {
    wordMap.set(key, { ...word, count: 1, lessonIds: [word.lessonId] });
  }
}
const supplementPath = join(repo, 'Doc', 'Dictionary', 'supplement.json');
const supplement = existsSync(supplementPath) ? JSON.parse(readFileSync(supplementPath, 'utf8')) : [];
for (const entry of supplement) {
  const term = String(entry.term ?? '').trim();
  if (!term) continue;
  const senses = [...new Set([...(entry.senses ?? []), entry.ko].filter(Boolean))];
  const aliases = [...new Set(entry.aliases ?? [])];
  const current = wordMap.get(term);
  if (current) {
    current.senses = [...new Set([...(current.senses ?? [current.ko]), ...senses].filter(Boolean))];
    current.aliases = [...new Set([...(current.aliases ?? []), ...aliases])];
    if (!current.reading && entry.reading) current.reading = entry.reading;
    continue;
  }
  wordMap.set(term, {
    term,
    reading: entry.reading ?? '',
    pos: entry.pos ?? '',
    ko: entry.ko ?? '',
    example: '',
    exampleKo: '',
    lessonId: '',
    vol: 0,
    no: 0,
    theme: '보강 단어',
    source: 'related',
    count: 0,
    lessonIds: [],
    senses: senses.length ? senses : [entry.ko ?? ''],
    aliases,
  });
}
for (const word of wordMap.values()) {
  word.senses = [...new Set([...(word.senses ?? [word.ko]), word.ko].filter(Boolean))];
}
const sourceCount = topics.reduce((sum, topic) => sum + topic.words.filter((word) => word.source !== 'related').length, 0);
const relatedCount = topics.reduce((sum, topic) => sum + topic.words.filter((word) => word.source === 'related').length, 0);
for (const topic of topics) topic.words = topic.words.filter((word) => word.source === 'related');
for (const word of wordMap.values()) word.pos = normalizePos(word);
for (const topic of topics) {
  for (const group of topic.groups ?? []) for (const word of group.words) word.pos = normalizePos(word);
}

const approvedStatus = new Map();
for (const word of wordMap.values()) {
  const approved = approvedExamples.get(word.term);
  if (!approved) continue;
  if (word.example && word.example.trim()) {
    approvedStatus.set(word.term, word.example.trim() === approved.text.trim() ? 'existing' : 'conflict');
    continue;
  }
  word.example = approved.text;
  word.exampleKo = approved.ko ?? '';
  if (approved.reading) word.exampleReading = approved.reading;
  approvedStatus.set(word.term, 'applied');
}
for (const topic of topics) for (const word of topic.words) {
  const approved = approvedExamples.get(word.term);
  if (!approved) continue;
  if (approvedStatus.get(word.term) === 'conflict') continue;
  if (word.example && word.example.trim()) continue;
  word.example = approved.text;
  word.exampleKo = approved.ko ?? '';
  if (approved.reading) word.exampleReading = approved.reading;
}
const approvedApplied = [...approvedStatus.values()].filter((value) => value === 'applied').length;
const approvedExisting = [...approvedStatus.values()].filter((value) => value === 'existing').length;
const approvedConflicts = [...approvedStatus.values()].filter((value) => value === 'conflict').length;
console.log(`approved examples: ${approvedApplied} applied, ${approvedExisting} already present, ${approvedConflicts} conflict(s) skipped, ${approvedExamples.size - approvedStatus.size} not in wordbook`);

const wordbook = {
  total: topics.reduce((sum, topic) => sum + topic.words.length, 0),
  unique: wordMap.size,
  major: [...wordMap.values()].sort((a, b) => b.count - a.count || a.vol - b.vol || a.no - b.no),
  topics,
};
writeFileSync(join(out, 'wordbook.json'), JSON.stringify(wordbook));
console.log(`wordbook: ${wordbook.total} entries, ${wordbook.unique} unique`);
const esc = (value) => String(value ?? '').replace(/\|/g, '\\|').replace(/\r?\n/g, ' ');
const doc = [
  '# JapanSpeak 단어장',
  '',
  '이 문서는 과별 원고의 `주요 단어와 표현`에서 자동 생성한다. 앱의 `단어장` 화면과 같은 데이터다.',
  '',
  `- 본문 표제어: ${sourceCount}개`,
  `- 주제 확장 표제어: ${relatedCount}개`,
  `- 보강 사전: ${supplement.length}개`,
  `- 보강 포함 고유 표제어: ${wordbook.unique}개`,
  '- 묶음 단어: 본문 단어를 제외한 확장 단어의 의미 묶음',
  '',
];
for (let vol = 1; vol <= 8; vol++) {
  doc.push(`## Vol.${vol}`, '');
  for (const topic of wordbook.topics.filter((item) => item.vol === vol)) {
    doc.push(`### ${topic.no}. ${topic.titleKo} (${topic.titleJa})`, '');
    doc.push('| 표제어 | 읽기 | 품사 | 뜻 | 예문 |');
    doc.push('| --- | --- | --- | --- | --- |');
    for (const word of topic.words) doc.push(`| ${esc(word.term)} | ${esc(word.reading)} | ${esc(word.pos)} | ${esc(word.ko)} | ${esc(word.example)} |`);
    doc.push('');
  }
}
writeFileSync(join(repo, 'Doc', 'Dictionary', 'wordbook.md'), doc.join('\n'));
for (const file of ['ja-tts-manifest.json', 'ko-tts-manifest.json']) if (!existsSync(join(out, file))) writeFileSync(join(out, file), '{}');
if (!existsSync(join(out, 'word-dict.json'))) writeFileSync(join(out, 'word-dict.json'), '{}');
const aiGlossesSource = join(repo, 'Doc', 'Dictionary', 'ai-glosses.json');
if (existsSync(aiGlossesSource)) writeFileSync(join(out, 'ai-glosses.json'), readFileSync(aiGlossesSource));
console.log(`JapanSpeak: ${lessons.length} lesson(s), ${meta.length} meta`);
