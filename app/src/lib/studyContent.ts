import type { Lesson, StudySource, Verse } from '../types/lesson';

export type StudyLine = { verse: Verse; source: 'text' | 'dialog' | 'vocab' | 'pattern'; speaker?: string; section?: string };
export const STUDY_SOURCES: { value: StudySource; label: string }[] = [
  { value: 'basic', label: '기본 대화' },
  { value: 'applied', label: '응용 대화' },
  { value: 'phrases', label: '핵심 문장' },
  { value: 'vocab', label: '주요 단어' },
  { value: 'topic', label: '묶음 단어' },
  { value: 'all', label: '전체' },
];
export const studySourceLabel = (source: StudySource) => STUDY_SOURCES.find((s) => s.value === source)!.label;
export const parseStudySource = (value: string | null, fallback: StudySource = 'all'): StudySource => {
  if (value === 'basic' || value === 'applied' || value === 'phrases' || value === 'vocab' || value === 'topic' || value === 'all') return value;
  if (value === 'dialog' || value === 'text') return 'basic';
  if (value === 'pattern') return 'phrases';
  return fallback;
};

/** 학습 대상 안내 문구: "대화+패턴 · 17문장" 형식으로 화면마다 통일한다. */
export const studyTargetText = (source: StudySource, count?: number) =>
  `${studySourceLabel(source)}${count === undefined ? '' : ` · ${count}문장`}`;

/** 함께 학습할 때는 대화 다음에 패턴 예문을 이어서 재생한다. */
export function studyLines(lesson: Lesson, source: StudySource): StudyLine[] {
  const basicDialog = lesson.dialogs.find((dialog) => dialog.title.includes('기본 대화')) ?? lesson.dialogs[0];
  const appliedDialog = lesson.dialogs.find((dialog) => dialog.title.includes('응용 대화'));
  const basic = source === 'basic' || source === 'all'
    ? (basicDialog?.turns ?? []).map((turn, index) => ({ ...turn, source: 'dialog' as const, section: index === 0 ? `기본 대화 · ${basicDialog?.title ?? ''}` : undefined }))
    : [];
  const applied = source === 'applied' || source === 'all'
    ? (appliedDialog?.turns ?? []).map((turn, index) => ({ ...turn, source: 'dialog' as const, section: index === 0 ? `응용 대화 · ${appliedDialog?.title ?? ''}` : undefined }))
    : [];
  const phrases = source === 'phrases' || source === 'all'
    ? lesson.patterns.flatMap((pattern) => pattern.examples.map((verse, index) => ({ verse, source: 'pattern' as const, section: index === 0 ? `핵심 문장 · ${pattern.title}` : undefined })))
    : [];
  const vocab = source === 'vocab' || source === 'all'
    ? lesson.vocab.map((word) => ({ verse: { zh: word.zh, pinyin: word.pinyin, ko: word.ko, chunks: [] }, source: 'vocab' as const, section: `주요 단어 · ${word.ko}` }))
    : [];
  const topic = source === 'topic' || source === 'all'
    ? lesson.topicWords.map((verse) => ({ verse, source: 'vocab' as const, section: '묶음 단어' }))
    : [];
  return [...basic, ...applied, ...phrases, ...vocab, ...topic];
}
