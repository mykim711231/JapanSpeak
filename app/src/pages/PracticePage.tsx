import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { loadLesson, loadMeta } from '../lib/contentLoader';
import LessonSelect from '../components/LessonSelect';
import { speakAsync } from '../lib/tts';
import HanText from '../components/HanText';
import Icon from '../components/Icon';
import type { Lesson, LessonMeta } from '../types/lesson';

export default function PracticePage() {
  const { id = '' } = useParams();
  const nav = useNavigate();
  const [lesson, setLesson] = useState<Lesson | null | undefined>(undefined);
  const [meta, setMeta] = useState<LessonMeta[]>([]);

  useEffect(() => { void loadMeta().then(setMeta); }, []);

  useEffect(() => {
    let active = true;
    setLesson(undefined);
    void loadLesson(id).then((value) => { if (active) setLesson(value ?? null); });
    return () => { active = false; };
  }, [id]);

  if (lesson === undefined) return <main className="p-4">불러오는 중…</main>;
  if (lesson === null) return <main className="p-4">과를 찾을 수 없습니다. <Link to="/study" className="text-brand">학습으로</Link></main>;

  const { questions, answers, listening } = lesson.practice;
  return (
    <main className="space-y-4 p-4 pb-28">
      <Link to={`/study?id=${id}`} className="text-sm text-slate-500">← 학습</Link>
      <LessonSelect label="과 선택" metas={meta} value={id} onChange={(next) => nav(`/lesson/${next}/practice`)} />
      <header>
        <p className="text-xs font-semibold text-brand">복습 · 듣고 답하기</p>
        <h1 className="mt-1 text-xl font-bold">{lesson.no}. {lesson.titleKo}</h1>
        <p lang="ja" className="text-sm text-slate-500">{lesson.titleZh} · {lesson.titlePinyin}</p>
      </header>

      <section className="rounded-2xl border border-slate-200 bg-white p-4">
        <h2 className="mb-2 text-sm font-bold text-brand">복습</h2>
        {questions.length === 0 ? <p className="text-sm text-slate-500">복습 문제가 아직 없어요.</p> : (
          <ol className="space-y-3">
            {questions.map((question, index) => (
              <li key={index}>
                <p className="text-sm font-medium">{index + 1}. {question.text}</p>
                {question.options.length > 0 && (
                  <ul className="mt-1 space-y-0.5 text-sm text-slate-600">
                    {question.options.map((option, optionIndex) => <li key={optionIndex}>{option}</li>)}
                  </ul>
                )}
              </li>
            ))}
          </ol>
        )}
        {answers && (
          <details className="mt-3 border-t border-slate-100 pt-3">
            <summary className="cursor-pointer text-xs text-slate-500">정답 보기</summary>
            <p className="mt-1 text-sm text-slate-700">{answers}</p>
          </details>
        )}
      </section>

      <section className="space-y-2">
        <h2 className="text-sm font-bold text-brand">듣고 답하기</h2>
        {listening.length === 0 && <p className="text-sm text-slate-500">듣고 답하기 문제가 아직 없어요.</p>}
        {listening.map((item, index) => (
          <article key={index} className="rounded-2xl border border-slate-200 bg-white p-4">
            <h3 className="font-semibold">{index + 1}. {item.title.replace(/^\d+\.\s*/, '')}</h3>
            <div className="mt-2 flex items-start gap-2">
              <button type="button" aria-label="상대 음성 듣기" onClick={() => void speakAsync(item.prompt)} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand text-white">
                <Icon name="speaker" size={16} />
              </button>
              <div className="min-w-0">
                <HanText zh={item.prompt} ruby />
                {item.hint && <p className="mt-1 text-xs text-slate-500">힌트: {item.hint}</p>}
              </div>
            </div>
            {item.example && (
              <div className="mt-2 rounded-lg bg-brand-50 p-2">
                <p className="text-xs text-slate-500">예시 답변</p>
                <HanText zh={item.example} ruby />
              </div>
            )}
            {item.check && <p className="mt-2 text-xs text-slate-500">확인: {item.check}</p>}
          </article>
        ))}
      </section>
    </main>
  );
}
