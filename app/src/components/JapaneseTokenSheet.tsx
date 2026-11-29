import { useEffect, useState } from 'react';
import { speakAsync } from '../lib/tts';
import {
  fallbackAiGlosses,
  loadAiGlosses,
  loadWordbook,
  lookupWordbookWords,
  type AiGlossFile,
  type Wordbook,
  type WordbookWord,
} from '../lib/wordbook';
import { useJapaneseTokenSheet } from '../stores/useJapaneseTokenSheet';
import Icon from './Icon';
import WordEntryDetails from './WordEntryDetails';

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
  const audioText = unique[0]?.term ?? aiMatches[0]?.term ?? target.base ?? target.surface;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40" onClick={close}>
      <div role="dialog" aria-modal="true" aria-label="단어장" onClick={(event) => event.stopPropagation()}
        className="max-h-[75vh] w-full max-w-xl space-y-3 overflow-y-auto rounded-t-3xl bg-white p-5 pb-8 shadow-xl">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <h2 className="text-sm font-semibold text-brand">단어장</h2>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <button type="button" aria-label="단어 듣기" onClick={() => void speakAsync(audioText)} className="inline-flex items-center gap-2 rounded-full bg-brand px-4 py-2 text-sm font-semibold text-white">
                <Icon name="speaker" size={15} />
                발음 듣기
              </button>
              <span lang="ja" className="font-hanzi break-words text-2xl font-semibold text-slate-900">{target.surface}</span>
              {target.reading && <span lang="ja" className="text-sm text-slate-600">{target.reading}</span>}
            </div>
          </div>
          <button type="button" aria-label="닫기" onClick={close} className="shrink-0 rounded-full border border-slate-200 px-4 py-2 text-sm font-medium">닫기</button>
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
            <div key={`ai-${gloss.term}`} className="rounded-xl border border-slate-200 p-3">
              <div className="flex flex-wrap items-center gap-2">
                <button type="button" aria-label={`${gloss.term} 듣기`} onClick={() => void speakAsync(gloss.term)} className="grid h-8 w-8 flex-none place-items-center rounded-full border border-amber-300 bg-amber-50 text-amber-900">
                  <Icon name="speaker" size={14} />
                </button>
                <b lang="ja" className="font-hanzi text-2xl font-semibold text-slate-900">{gloss.term}</b>
                {gloss.reading && <span lang="ja" className="text-sm text-slate-600">{gloss.reading}</span>}
              </div>
              <p className="mt-2 inline-flex rounded-full bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-900">AI 생성 뜻 · 틀릴 수 있음</p>
              {primary && <p className="mt-2 text-base font-medium text-slate-900">{primary}</p>}
              {others.length > 0 && (
                <details className="mt-2 rounded-xl border border-slate-200 p-3">
                  <summary className="cursor-pointer select-none text-sm font-semibold text-brand">+ 다른 뜻 {others.length}개</summary>
                  <ol className="mt-2 list-inside list-decimal space-y-0.5 text-sm text-slate-700">
                    {others.map((meaning, index) => <li key={index}>{meaning}</li>)}
                  </ol>
                </details>
              )}
              <p className="mt-2 text-xs text-slate-600">AI가 문맥을 참고해 만든 뜻이며 언어 전문가 검증 전입니다.</p>
            </div>
          );
        })}
        {unique.map((word) => (
          <div key={word.term} className="rounded-xl border border-slate-200 p-3">
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" aria-label={`${word.term} 듣기`} onClick={() => void speakAsync(word.term)} className="grid h-8 w-8 flex-none place-items-center rounded-full bg-brand text-white">
                <Icon name="speaker" size={14} />
              </button>
              <b lang="ja" className="font-hanzi text-2xl font-semibold text-slate-900">{word.term}</b>
              {word.reading && <span lang="ja" className="text-sm text-slate-600">{word.reading}</span>}
              {word.pos && <span className="text-xs text-slate-500">· {word.pos}</span>}
            </div>
            <WordEntryDetails word={word} onNavigate={close} />
          </div>
        ))}
      </div>
    </div>
  );
}
