const B = import.meta.env.BASE_URL;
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
};
export type WordbookTopic = {
  id: string;
  vol: number;
  no: number;
  titleJa: string;
  titleKo: string;
  themeKo?: string;
  words: WordbookWord[];
  groups?: { title: string; words: WordbookWord[] }[];
};
export type Wordbook = { total: number; unique: number; major: WordbookWord[]; topics: WordbookTopic[] };

export const wordMeanings = (word: Pick<WordbookWord, 'senses' | 'ko'>): string[] => {
  const values = word.senses?.length ? word.senses : (word.ko ? [word.ko] : []);
  return values.filter((value) => value.trim().length > 0);
};

let pending: Promise<Wordbook> | null = null;
export const loadWordbook = (): Promise<Wordbook> =>
  (pending ??= fetch(`${B}data/wordbook.json`)
    .then((response) => response.json() as Promise<Wordbook>)
    .catch(() => ({ total: 0, unique: 0, major: [], topics: [] })));
