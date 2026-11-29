import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from './Icon';
import { speakAsync } from '../lib/tts';
import { loadWordbook, wordMeanings, type Wordbook, type WordbookTopic, type WordbookWord } from '../lib/wordbook';

function TopicWordGroup({ title, words }: { title: string; words: WordbookWord[] }) {
  if (!words.length) return null;
  return (
    <section className="space-y-1.5">
      <h3 className="text-xs font-bold text-brand">{title} <span className="font-normal text-slate-400">({words.length})</span></h3>
      <ul className="space-y-2">
        {words.map((word) => {
          const [primary, ...others] = wordMeanings(word);
          return (
            <li key={word.term} className="rounded-xl border border-slate-200 bg-white p-3">
              <div className="flex items-center gap-2">
                <button type="button" aria-label={`${word.term} 듣기`} onClick={() => void speakAsync(word.term)} className="grid h-8 w-8 flex-none place-items-center rounded-full bg-brand-50 text-brand">
                  <Icon name="speaker" size={14} />
                </button>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline gap-x-2">
                    <b lang="ja" className="font-hanzi text-base">{word.term}</b>
                    {word.reading && word.reading !== word.term && <span lang="ja" className="text-xs text-slate-500">{word.reading}</span>}
                    {word.pos && <span className="text-[10px] text-slate-400">{word.pos}</span>}
                  </div>
                  {primary && <p className="truncate text-xs text-slate-600">{primary}</p>}
                </div>
              </div>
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
                  <p lang="ja" className="font-hanzi text-sm text-slate-800">{word.example}</p>
                  {word.exampleKo && <p className="mt-0.5 text-xs text-slate-600">{word.exampleKo}</p>}
                </div>
              )}
              {word.lessonId && (
                <Link to={`/lesson/${word.lessonId}`} className="mt-1 inline-block text-xs text-brand underline">
                  출처 · {word.lessonId} 과에서 보기
                </Link>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function TopicFlashcards({ topic, onClose }: { topic: WordbookTopic; onClose: () => void }) {
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const word = topic.words[index];
  if (!word) return null;
  const [primary, ...others] = wordMeanings(word);

  const next = () => {
    if (index + 1 >= topic.words.length) {
      setIndex(0);
      setRevealed(false);
      return;
    }
    setIndex((value) => value + 1);
    setRevealed(false);
  };

  return (
    <section className="space-y-3" aria-label="묶음 단어 암기">
      <div className="flex items-center justify-between gap-2">
        <button type="button" className="text-sm text-slate-500" onClick={onClose}>← 묶음 단어</button>
        <span className="text-xs text-slate-500">{index + 1}/{topic.words.length}</span>
      </div>
      <div className="rounded-2xl border border-slate-200 bg-white p-5 text-center shadow-sm">
        <p className="text-xs text-slate-500">{topic.titleKo} · {topic.titleJa}</p>
        {word.source === 'related' && <span className="mt-1 inline-block rounded-full bg-brand-50 px-2 py-0.5 text-[10px] font-semibold text-brand">확장 단어</span>}
        <p lang="ja" className="mt-4 font-hanzi text-5xl font-bold">{word.term}</p>
        {word.reading && word.reading !== word.term && <p className="mt-2 text-sm text-slate-500">{word.reading}</p>}
        <button type="button" onClick={() => void speakAsync(word.term)} className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-brand">
          <Icon name="speaker" size={16} /> 발음 듣기
        </button>
        {revealed && (
          <div className="mt-5 space-y-2 border-t border-slate-100 pt-4">
            {primary && <p className="text-lg font-semibold">{primary}</p>}
            {word.pos && <p className="text-xs text-slate-500">{word.pos}</p>}
            {others.length > 0 && (
              <details className="text-left">
                <summary className="cursor-pointer select-none text-xs text-slate-500">+ 다른 뜻 {others.length}개</summary>
                <ol className="mt-1 list-inside list-decimal space-y-0.5 text-sm text-slate-700">
                  {others.map((meaning, index) => <li key={index}>{meaning}</li>)}
                </ol>
              </details>
            )}
            {word.example && <p lang="ja" className="font-hanzi text-sm">{word.example}</p>}
            {word.exampleKo && <p className="text-xs text-slate-500">{word.exampleKo}</p>}
            {word.lessonId && <Link to={`/lesson/${word.lessonId}`} className="inline-block text-xs text-brand underline">출처 · 이 단어가 나온 {word.lessonId} 과 보기</Link>}
          </div>
        )}
      </div>
      {!revealed ? (
        <button type="button" className="w-full rounded-xl bg-brand px-4 py-3 font-semibold text-white" onClick={() => setRevealed(true)}>뜻 보기</button>
      ) : (
        <div className="grid grid-cols-2 gap-2">
          <button type="button" className="rounded-xl border border-slate-200 bg-white px-4 py-3 font-semibold" onClick={() => { setRevealed(false); next(); }}>다시</button>
          <button type="button" className="rounded-xl bg-brand px-4 py-3 font-semibold text-white" onClick={next}>{index + 1 >= topic.words.length ? '처음부터' : '알았어요'}</button>
        </div>
      )}
    </section>
  );
}

function TopicDetail({ topic, onClose }: { topic: WordbookTopic; onClose: () => void }) {
  const [flash, setFlash] = useState(false);
  if (flash) return <TopicFlashcards topic={topic} onClose={() => setFlash(false)} />;
  const groups = topic.groups?.length ? topic.groups : [{ title: '함께 외울 확장 단어', words: topic.words }];
  return (
    <section className="space-y-3" aria-label="묶음 단어">
      <div className="flex items-center justify-between gap-2">
        <button type="button" className="text-sm text-slate-500" onClick={onClose}>← 묶음 단어</button>
        <span className="text-xs text-slate-500">{topic.words.length}단어</span>
      </div>
      <div>
        <h2 className="text-base font-bold">{topic.themeKo || topic.titleKo}</h2>
        <p className="text-xs text-slate-500">{topic.themeKo ? `${topic.titleKo} · ` : ''}<span lang="ja">{topic.titleJa}</span></p>
      </div>
      {groups.map((group) => <TopicWordGroup key={group.title} title={group.title} words={group.words} />)}
      <button type="button" className="w-full rounded-xl bg-brand px-4 py-3 font-semibold text-white" onClick={() => setFlash(true)}>
        플래시카드로 묶음 암기 ({topic.words.length}단어)
      </button>
    </section>
  );
}

export default function WordbookView() {
  const [book, setBook] = useState<Wordbook | null>(null);
  const [vol, setVol] = useState(1);
  const [topic, setTopic] = useState<WordbookTopic | null>(null);
  useEffect(() => { void loadWordbook().then(setBook); }, []);
  const volumes = useMemo(() => [...new Set(book?.topics.map((item) => item.vol) ?? [])], [book]);
  const topics = useMemo(() => book?.topics.filter((item) => item.vol === vol) ?? [], [book, vol]);

  if (topic) return <TopicDetail topic={topic} onClose={() => setTopic(null)} />;

  return (
    <div className="space-y-4">
      <p className="text-xs text-slate-500">과별 주제에 맞는 확장 단어를 의미 묶음으로 정리했습니다. 본문 단어는 주요 단어 탭에서 확인하세요.</p>
      <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="권 선택">
        {volumes.map((value) => (
          <button key={value} type="button" role="tab" aria-selected={vol === value} onClick={() => setVol(value)} className={`rounded-full border px-3 py-1.5 text-sm font-semibold ${vol === value ? 'border-brand bg-brand text-white' : 'border-slate-200 bg-white text-slate-600'}`}>Vol.{value}</button>
        ))}
      </div>
      <ul className="space-y-2">
        {topics.map((item) => (
          <li key={item.id}>
            <button type="button" onClick={() => setTopic(item)} className="w-full rounded-xl border border-slate-200 bg-white p-3 text-left">
              <span className="flex items-center justify-between gap-2">
                <span className="min-w-0">
                  <span className="block text-sm font-semibold">{item.no}. {item.themeKo || item.titleKo}</span>
                  {item.themeKo && <span className="block text-[10px] text-slate-400">{item.titleKo}</span>}
                  <span lang="ja" className="block truncate text-xs text-slate-500">{item.titleJa} · {item.words.length}단어 · 묶음 암기</span>
                </span>
                <Icon name="chevronRight" size={18} className="text-slate-400" />
              </span>
              <span className="mt-1 block truncate text-xs text-slate-400">{item.words.map((word) => word.term).join(' · ')}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
