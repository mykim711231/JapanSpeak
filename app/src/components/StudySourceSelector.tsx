import { STUDY_SOURCES } from '../lib/studyContent';
import type { Lesson, StudySource } from '../types/lesson';

export default function StudySourceSelector({ value, onChange, lesson }: {
  value: StudySource; onChange: (source: StudySource) => void; lesson?: Lesson | null;
}) {
  const hasBasic = !lesson || lesson.dialogs.some((d) => d.title.includes('기본 대화') && d.turns.length > 0) || (lesson.dialogs[0]?.turns.length ?? 0) > 0;
  const hasApplied = !lesson || lesson.dialogs.some((d) => d.title.includes('응용 대화') && d.turns.length > 0);
  const hasPhrases = !lesson || lesson.patterns.some((p) => p.examples.length > 0);
  const hasVocab = !lesson || lesson.vocab.length > 0;
  const hasTopic = !lesson || (lesson.topicWords?.length ?? 0) > 0;
  const available: Record<StudySource, boolean> = { basic: hasBasic, applied: hasApplied, phrases: hasPhrases, vocab: hasVocab, topic: hasTopic, all: hasBasic || hasApplied || hasPhrases || hasVocab || hasTopic };
  return (
    <div role="group" aria-label="학습 대상" className="flex flex-wrap gap-2">
      <span className="w-full text-sm font-semibold">학습 대상</span>
      {STUDY_SOURCES.map(({ value: source, label }) => (
        <button key={source} type="button" aria-pressed={value === source}
          disabled={!available[source]}
          onClick={() => { if (value !== source) onChange(source); }}
          className={`flex-1 whitespace-nowrap rounded-full border px-3 py-2 text-sm font-semibold disabled:opacity-40 ${value === source ? 'border-brand bg-brand text-white' : 'border-slate-200 bg-white text-slate-600'}`}>
          {label}
        </button>
      ))}
    </div>
  );
}
