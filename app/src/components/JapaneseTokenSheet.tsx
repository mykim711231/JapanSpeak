import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { speakAsync } from '../lib/tts';
import { fallbackAiGlosses, loadAiGlosses, loadWordbook, lookupWordbookWords, wordMeanings, type AiGlossFile, type Wordbook, type WordbookWord } from '../lib/wordbook';
import { useJapaneseTokenSheet } from '../stores/useJapaneseTokenSheet';
import Icon from './Icon';

export default function JapaneseTokenSheet() {
  const { target, close } = useJapaneseTokenSheet();
  const [book, setBook] = useState<Wordbook | null>(null);
  const [aiGlosses, setAiGlosses] = useState<AiGlossFile | null>(null);

  useEffect(() => {
    if (!target) return;
    let alive = true;
    setBook(null);
    setAiGlosses(null);
    void loadWordbook().then((value) => { if (alive) setBook(value); });
    void loadAiGlosses().then((value) => { if (alive) setAiGlosses(value); });
    return () => { alive = false; };
  }, [target]);
  useEffect(() => {
    if (!target) return;
    const listener = (event: KeyboardEvent) => { if (event.key === 'Escape') close(); };
    window.addEventListener('keydown', listener);
    return () => window.removeEventListener('keydown', listener);
  }, [target, close]);

  if (!target) return null;
  const matches = book ? lookupWordbookWords(book, target) : [];
  const unique = [...new Map<string, WordbookWord>(matches.map((word) => [word.term, word])).values()];
  const aiMatches = book && aiGlosses ? fallbackAiGlosses(book, aiGlosses, target) : [];
  const audioText = unique[0]?.term ?? target.surface;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40" onClick={close}>
      <div role="dialog" aria-modal="true" aria-label="일본어 단어" onClick={(event) => event.stopPropagation()}
        className="max-h-[75vh] w-full max-w-xl space-y-3 overflow-y-auto rounded-t-2xl bg-white p-4 pb-8">
        <div className="flex items-center gap-3">
          <button type="button" aria-label="단어 듣기" onClick={() => void speakAsync(audioText)} className="flex h-10 w-10 items-center justify-center rounded-full bg-brand text-white">
            <Icon name="speaker" size={18} />
          </button>
          <div className="min-w-0 flex-1">
            <span lang="ja" className="font-hanzi text-3xl">{target.surface}</span>
            {target.reading && target.reading !== target.surface && <span lang="ja" className="ml-2 text-sm text-slate-500">{target.reading}</span>}
          </div>
          <button type="button" aria-label="닫기" onClick={close} className="h-9 w-9 text-xl leading-none text-slate-500">×</button>
        </div>

        {(!book || !aiGlosses) && <p className="text-sm text-slate-500">단어장을 불러오는 중…</p>}
        {book && aiGlosses && unique.length === 0 && aiMatches.length === 0 && (
          <div className="rounded-xl bg-slate-50 p-3 text-sm text-slate-600">
            <p>이 단어는 아직 단어장에 수록되지 않았어요.</p>
            <p className="mt-1 text-xs text-slate-500">읽기: {target.reading || '없음'}</p>
          </div>
        )}
        {aiMatches.map((gloss) => {
          const [primary, ...others] = gloss.glosses.filter((value) => value.trim().length > 0);
          return (
            <div key={`ai-${gloss.term}`} className="rounded-xl border border-amber-300 bg-amber-50 p-3">
              <div className="flex flex-wrap items-center gap-2">
                <b lang="ja" className="font-hanzi text-lg">{gloss.term}</b>
                {gloss.reading && <span lang="ja" className="text-xs text-slate-500">{gloss.reading}</span>}
                <span className="rounded-full bg-amber-200 px-2 py-0.5 text-xs font-semibold text-amber-900">AI 생성 뜻 · 틀릴 수 있음</span>
              </div>
              {primary && <p className="mt-1 text-sm font-medium text-slate-800">{primary}</p>}
              {others.length > 0 && (
                <details className="mt-1">
                  <summary className="cursor-pointer select-none text-xs text-slate-600">+ 다른 뜻 {others.length}개</summary>
                  <ol className="mt-1 list-inside list-decimal space-y-0.5 text-sm text-slate-700">
                    {others.map((meaning, index) => <li key={index}>{meaning}</li>)}
                  </ol>
                </details>
              )}
            </div>
          );
        })}
        {unique.map((word) => {
          const [primary, ...others] = wordMeanings(word);
          return (
            <div key={word.term} className="rounded-xl border border-slate-200 p-3">
              <div className="flex flex-wrap items-center gap-2">
                <button type="button" aria-label={`${word.term} 듣기`} onClick={() => void speakAsync(word.term)} className="grid h-7 w-7 flex-none place-items-center rounded-full bg-brand-50 text-brand">
                  <Icon name="speaker" size={13} />
                </button>
                <b lang="ja" className="font-hanzi text-lg">{word.term}</b>
                {word.reading && word.reading !== word.term && <span lang="ja" className="text-xs text-slate-500">{word.reading}</span>}
                {word.pos && <span className="text-xs text-slate-500">· {word.pos}</span>}
              </div>
              {primary && <p className="mt-1 text-sm font-medium text-slate-800">{primary}</p>}
              {others.length > 0 && (
                <details className="mt-1">
                  <summary className="cursor-pointer select-none text-xs text-slate-500">+ 다른 뜻 {others.length}개</summary>
                  <ol className="mt-1 list-inside list-decimal space-y-0.5 text-sm text-slate-700">
                    {others.map((meaning, index) => <li key={index}>{meaning}</li>)}
                  </ol>
                </details>
              )}
              {word.example && (
                <div className="mt-2 rounded-lg bg-slate-50 p-2">
                  <p lang="ja" className="font-hanzi text-base text-slate-800">{word.example}</p>
                  {word.exampleKo && <p className="mt-0.5 text-xs text-slate-600">{word.exampleKo}</p>}
                </div>
              )}
              {word.lessonId && (
                <Link to={`/lesson/${word.lessonId}`} onClick={close} className="mt-1 inline-block text-xs text-brand underline">
                  출처 · {word.lessonId} 과에서 보기
                </Link>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
