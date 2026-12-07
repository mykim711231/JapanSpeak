const B = import.meta.env.BASE_URL;
export type WordbookExample = {
  text: string;
  reading?: string;
  ko?: string;
};
export type WordbookRelated = {
  entryId?: string;
  term?: string;
  reading?: string;
  ko?: string;
  relation?: string;
  note?: string;
};
export type WordbookEtymology = string | { summary?: string; kind?: string; source?: string };
export type MemoryGroupKind = 'meaning' | 'nuance' | 'synonym' | 'antonym' | 'related' | 'confusable' | 'situation';
export type WordbookWord = {
  term: string;
  reading: string;
  pos: string;
  ko: string;
  example: string;
  exampleKo: string;
  exampleReading?: string;
  lessonId: string;
  vol: number;
  no: number;
  theme: string;
  count?: number;
  lessonIds?: string[];
  senses?: string[];
  aliases?: string[];
  source?: 'lesson' | 'related';
  etymology?: WordbookEtymology;
  examples?: WordbookExample[];
  related?: WordbookRelated[];
  nuance?: string;
  relation?: string;
};
export type WordbookTopic = {
  id: string;
  vol: number;
  no: number;
  titleJa: string;
  titleKo: string;
  themeKo?: string;
  words: WordbookWord[];
  groups?: {
    title: string;
    words: WordbookWord[];
    kind?: MemoryGroupKind;
    description?: string;
    sourceSubSituationId?: string;
    showExamples?: boolean;
    scope?: 'lesson' | 'series';
  }[];
};
export type Wordbook = { total: number; unique: number; major: WordbookWord[]; topics: WordbookTopic[] };

export type AiGloss = {
  term: string;
  lemma?: string;
  reading?: string;
  pos?: string;
  glosses: string[];
};
export type AiGlossFile = { count?: number; entries: AiGloss[] };
const EMPTY_AI_GLOSSES: AiGlossFile = { entries: [] };

export const wordMeanings = (word: Pick<WordbookWord, 'senses' | 'ko'>): string[] => {
  const values = word.senses?.length ? word.senses : (word.ko ? [word.ko] : []);
  return values.filter((value) => value.trim().length > 0);
};

const cleanText = (value: unknown): string => (typeof value === 'string' ? value.trim() : '');

export const wordEtymology = (word: Pick<WordbookWord, 'etymology'>): string => {
  const value = word.etymology;
  if (!value) return '';
  return typeof value === 'string' ? value.trim() : cleanText(value.summary);
};

export const wordExamples = (
  word: Pick<WordbookWord, 'examples' | 'example' | 'exampleReading' | 'exampleKo'>,
): WordbookExample[] => {
  const values = word.examples?.length
    ? word.examples
    : (cleanText(word.example) ? [{ text: word.example, reading: word.exampleReading, ko: word.exampleKo }] : []);
  return values
    .map((item) => ({ text: cleanText(item.text), reading: cleanText(item.reading), ko: cleanText(item.ko) }))
    .filter((item) => item.text.length > 0);
};

export const wordRelated = (word: Pick<WordbookWord, 'related'>): WordbookRelated[] =>
  (word.related ?? []).filter((item) => cleanText(item.term) || cleanText(item.entryId) || cleanText(item.note));

export const wordLessonSources = (word: Pick<WordbookWord, 'lessonId' | 'lessonIds'>): string[] => {
  const ids = [word.lessonId, ...(word.lessonIds ?? [])].filter((id): id is string => Boolean(id && id.trim()));
  return [...new Set(ids)];
};

const mergeMdWords = (book: Wordbook, words: WordbookWord[]): Wordbook => {
  const byTerm = new Map(book.major.map((word) => [word.term, word]));
  for (const md of words) {
    const current = byTerm.get(md.term);
    if (!current) {
      byTerm.set(md.term, md);
      continue;
    }
    current.senses = [...new Set([...(current.senses ?? []), ...(md.senses ?? [])])].filter(Boolean);
    if (!current.reading && md.reading) current.reading = md.reading;
    if (!current.etymology && md.etymology) current.etymology = md.etymology;
  }
  const major = [...byTerm.values()];
  return { ...book, major, unique: Math.max(book.unique, major.length), total: Math.max(book.total, major.length) };
};

let pending: Promise<Wordbook> | null = null;
export const loadWordbook = (): Promise<Wordbook> =>
  (pending ??= Promise.all([
    fetch(`${B}data/wordbook.json`).then((response) => response.json() as Promise<Wordbook>),
    fetch(`${B}data/md-words.json`).then((response) => (response.ok ? (response.json() as Promise<WordbookWord[]>) : [])),
  ])
    .then(([book, mdWords]) => mergeMdWords(book, mdWords))
    .catch(() => ({ total: 0, unique: 0, major: [], topics: [] })));

let aiPending: Promise<AiGlossFile> | null = null;
export const loadAiGlosses = (): Promise<AiGlossFile> =>
  (aiPending ??= fetch(`${B}data/ai-glosses.json`)
    .then((response) => (response.ok ? (response.json() as Promise<AiGlossFile>) : EMPTY_AI_GLOSSES))
    .catch(() => EMPTY_AI_GLOSSES));

export type JapaneseLookupTarget = {
  surface: string;
  reading: string;
  base: string;
  pos: string;
  sentence?: string;
  start?: number;
  end?: number;
};

const VERB_STEM_SUFFIXES = [
  'ていました', 'ていません', 'ています', 'ていない', 'ていた', 'ている',
  'ております', 'ており', 'てください',
  'ましょう', 'ません', 'ました', 'ます',
  'なかった', 'ない',
  'する', 'します', 'した', 'して',
  'て', 'た',
];
const MAX_COMPOUND_LENGTH = 8;
const WORD_LIKE = /^[^、。！？「」『』（）\s]+$/u;
const hasKanji = (value: string) => /[\u3400-\u9fff]/u.test(value);

type LookupIndex = {
  byTerm: Map<string, WordbookWord[]>;
  byAlias: Map<string, WordbookWord[]>;
  byReading: Map<string, WordbookWord[]>;
  byStem: Map<string, WordbookWord[]>;
  nounTerms: Set<string>;
  maxNounLength: number;
};
const indexes = new WeakMap<Wordbook, LookupIndex>();

const push = (map: Map<string, WordbookWord[]>, key: string | undefined, word: WordbookWord) => {
  if (!key) return;
  const values = map.get(key);
  if (values) values.push(word);
  else map.set(key, [word]);
};

const dedupeByTerm = (words: WordbookWord[]): WordbookWord[] =>
  [...new Map<string, WordbookWord>(words.map((word) => [word.term, word])).values()];

const buildIndex = (book: Wordbook): LookupIndex => {
  const index: LookupIndex = {
    byTerm: new Map(), byAlias: new Map(), byReading: new Map(), byStem: new Map(),
    nounTerms: new Set(), maxNounLength: 0,
  };
  for (const word of book.major) {
    if (wordMeanings(word).length === 0) continue;
    push(index.byTerm, word.term, word);
    for (const alias of word.aliases ?? []) push(index.byAlias, alias, word);
    push(index.byReading, word.reading, word);
    if ((word.pos ?? '').includes('동사')) {
      for (const suffix of VERB_STEM_SUFFIXES) {
        if (word.term.length <= suffix.length || !word.term.endsWith(suffix)) continue;
        const stem = word.term.slice(0, -suffix.length);
        if ([...stem].length >= 2 && hasKanji(stem)) push(index.byStem, stem, word);
      }
    }
    if (/명사|고유명사|의존명사/.test(word.pos ?? '') && WORD_LIKE.test(word.term)) {
      const length = [...word.term].length;
      if (length <= MAX_COMPOUND_LENGTH) {
        index.nounTerms.add(word.term);
        index.maxNounLength = Math.max(index.maxNounLength, length);
      }
    }
  }
  return index;
};

const getIndex = (book: Wordbook): LookupIndex => {
  const cached = indexes.get(book);
  if (cached) return cached;
  const index = buildIndex(book);
  indexes.set(book, index);
  return index;
};

/** 문장 안에서 클릭한 토큰을 감싸는 가장 긴 단어장 명사(복합어)를 찾는다. */
const findCompound = (index: LookupIndex, sentence: string, start: number, end: number): string | null => {
  const chars = [...sentence];
  const tokenLength = end - start;
  const maxLength = Math.min(index.maxNounLength, chars.length);
  for (let length = maxLength; length > tokenLength; length -= 1) {
    for (let from = Math.max(0, end - length); from <= start && from + length <= chars.length; from += 1) {
      const candidate = chars.slice(from, from + length).join('');
      if (index.nounTerms.has(candidate)) return candidate;
    }
  }
  return null;
};

/**
 * 기존 단어장만으로 클릭한 토큰을 찾는다. 새 뜻·읽기·표제어는 만들지 않는다.
 * 1) 표제어·별칭·읽기 정확히 일치
 * 2) 활용형 표면을 단어장 동사 항목의 어간에 맞춤
 * 3) 명사 토큰이 문장 속 단어장 복합명사에 포함되면 그 복합명사
 */
export const lookupWordbookWords = (book: Wordbook, target: JapaneseLookupTarget): WordbookWord[] => {
  const index = getIndex(book);
  const exact = dedupeByTerm([
    ...(index.byTerm.get(target.surface) ?? []),
    ...(index.byTerm.get(target.base) ?? []),
    ...(index.byAlias.get(target.surface) ?? []),
    ...(index.byAlias.get(target.base) ?? []),
    ...(target.reading ? index.byReading.get(target.reading) ?? [] : []),
  ]);
  if (exact.length) return exact;

  const stem = dedupeByTerm([
    ...(index.byStem.get(target.surface) ?? []),
    ...(index.byStem.get(target.base) ?? []),
  ]);
  if (stem.length) return stem;

  if (target.pos === '名詞' && target.sentence
    && Number.isInteger(target.start) && Number.isInteger(target.end)) {
    const compound = findCompound(index, target.sentence, target.start!, target.end!);
    if (compound) return dedupeByTerm(index.byTerm.get(compound) ?? []);
  }
  return [];
};

const aiLookupKeys = (target: JapaneseLookupTarget): Set<string> =>
  new Set([target.surface, target.base].filter((value): value is string => Boolean(value)));

/** 표면·기본형·표제어로 AI 문맥 뜻을 찾는다. 읽기·품사·예문은 만들지 않는다. */
export const lookupAiGlosses = (file: AiGlossFile, target: JapaneseLookupTarget): AiGloss[] => {
  const keys = aiLookupKeys(target);
  return file.entries.filter((entry) =>
    keys.has(entry.term) || (Boolean(entry.lemma) && keys.has(entry.lemma!)));
};

/** 기존 단어장에 한국어 뜻이 하나도 없을 때만 AI 문맥 뜻을 대신 쓴다. */
export const fallbackAiGlosses = (book: Wordbook, file: AiGlossFile, target: JapaneseLookupTarget): AiGloss[] => {
  const words = lookupWordbookWords(book, target);
  if (words.some((word) => wordMeanings(word).length > 0)) return [];
  return lookupAiGlosses(file, target);
};
