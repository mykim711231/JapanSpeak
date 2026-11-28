export const EXPRESSION_LABELS = {
  basic: '기본 대화',
  applied: '응용 대화',
  required: '필수 표현',
  expanded: '확장 표현',
  vocab: '주요 단어',
} as const;

export type ExpressionKind = keyof typeof EXPRESSION_LABELS;
export type Expression = { kind: ExpressionKind; index: number; zh: string; reading: string; ko: string };
type SearchLesson = {
  id: string; vol: number; no: number;
  titleKo: string; titleZh: string; titlePinyin: string;
  keywords: string; goal: string;
  expressions: Expression[];
};
type Prepared = { text: string };
type PreparedExpression = { entry: Expression; zh: Prepared; reading: Prepared; ko: Prepared };
type PreparedLesson = { lesson: SearchLesson; titles: Prepared[]; keywords: Prepared[]; goal: Prepared; expressions: PreparedExpression[] };
type Hit = { lesson: SearchLesson; entry: Expression; score: number };

const normalize = (value: string): Prepared => ({
  text: value.normalize('NFKC').toLowerCase().replace(/\s+/g, ''),
});
const includes = (value: Prepared, query: Prepared) => !!query.text && value.text.includes(query.text);
const score = (value: Prepared, query: Prepared) => includes(value, query) ? (value.text === query.text ? 4 : 2) : 0;

export function prepareSearchIndex(lessons: SearchLesson[]): PreparedLesson[] {
  return lessons.map((lesson) => ({
    lesson,
    titles: [normalize(lesson.titleKo), normalize(lesson.titleZh), normalize(lesson.titlePinyin)],
    keywords: normalize(lesson.keywords).text.split(/[,、·\s]+/u).filter(Boolean).map((text) => ({ text })),
    goal: normalize(lesson.goal),
    expressions: lesson.expressions.map((entry) => ({
      entry,
      zh: normalize(entry.zh),
      reading: normalize(entry.reading),
      ko: normalize(entry.ko),
    })),
  }));
}

export function searchExpressions(index: PreparedLesson[], raw: string) {
  const query = normalize(raw);
  const related: { lesson: SearchLesson; score: number }[] = [];
  const expressions: Hit[] = [];
  if (!query.text) return { related, expressions };
  for (const row of index) {
    let relevance = Math.max(0, ...row.titles.map((value) => score(value, query) * 2), score(row.goal, query));
    const hits: Hit[] = [];
    for (const item of row.expressions) {
      const direct = Math.max(score(item.zh, query), score(item.reading, query), score(item.ko, query));
      if (!direct) continue;
      hits.push({ lesson: row.lesson, entry: item.entry, score: direct });
    }
    if (relevance || hits.length) related.push({ lesson: row.lesson, score: relevance || 1 });
    expressions.push(...hits);
  }
  related.sort((a, b) => b.score - a.score);
  expressions.sort((a, b) => b.score - a.score);
  return { related, expressions };
}

let indexRequest: Promise<PreparedLesson[]> | undefined;
export function loadExpressionIndex() {
  indexRequest ??= fetch(`${import.meta.env.BASE_URL}data/expression-index.json`)
    .then(async (response) => {
      if (!response.ok) throw new Error('표현 검색 자료를 불러올 수 없습니다.');
      const lessons: SearchLesson[] = await response.json();
      return prepareSearchIndex(lessons);
    })
    .catch((error) => { indexRequest = undefined; throw error; });
  return indexRequest;
}
