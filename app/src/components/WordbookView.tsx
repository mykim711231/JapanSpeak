import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from './Icon';
import { speakAsync } from '../lib/tts';
import { loadWordbook, type Wordbook, type WordbookTopic, type WordbookWord } from '../lib/wordbook';
import { useJapaneseTokenSheet } from '../stores/useJapaneseTokenSheet';

type Tab = 'basic' | 'topics';

function WordRow({ word }: { word: WordbookWord }) {
  const open = useJapaneseTokenSheet((state) => state.open);
  return (
    <li className="flex items-center gap-2 border-b border-slate-100 px-3 py-3 last:border-0">
      <button
        type="button"
        aria-label={`${word.term} 발음 듣기`}
        onClick={() => void speakAsync(word.term)}
        className="grid h-9 w-9 flex-none place-items-center rounded-full bg-brand-50 text-brand"
      >
        <Icon name="speaker" size={16} />
      </button>
      <button
        type="button"
        onClick={() => open({ surface: word.term, reading: word.reading, base: word.term, pos: word.pos })}
        className="min-w-0 flex-1 text-left"
      >
        <span className="flex flex-wrap items-baseline gap-x-2">
          <b lang="ja" className="font-hanzi text-base">{word.term}</b>
          <span className="text-xs text-slate-500">{word.reading}</span>
          {word.count && word.count > 1 && <span className="rounded-full bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-500">{word.count}회</span>}
        </span>
        <span className="block truncate text-xs text-slate-600">{word.ko}{word.pos ? ` · ${word.pos}` : ''}{word.senses && word.senses.length > 1 ? ` · 뜻 ${word.senses.length}개` : ''}</span>
      </button>
      {word.lessonId && <Link to={`/lesson/${word.lessonId}`} aria-label={`${word.term}이 나온 과 열기`} className="p-2 text-slate-400">
        <Icon name="chevronRight" size={16} />
      </Link>}
    </li>
  );
}

function TopicWordGroup({ title, words }: { title: string; words: WordbookWord[] }) {
  if (!words.length) return null;
  return (
    <section className="space-y-1.5">
      <h3 className="text-xs font-bold text-brand">{title} <span className="font-normal text-slate-400">({words.length})</span></h3>
      <ul className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        {words.map((word) => (
          <li key={word.term} className="flex items-center gap-2 border-b border-slate-100 px-3 py-2.5 last:border-0">
            <button type="button" aria-label={`${word.term} 듣기`} onClick={() => void speakAsync(word.term)} className="grid h-8 w-8 flex-none place-items-center rounded-full bg-brand-50 text-brand">
              <Icon name="speaker" size={14} />
            </button>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-baseline gap-x-2">
                <b lang="ja" className="font-hanzi text-base">{word.term}</b>
                {word.reading && word.reading !== word.term && <span lang="ja" className="text-xs text-slate-500">{word.reading}</span>}
                {word.pos && <span className="text-[10px] text-slate-400">{word.pos}</span>}
              </div>
              <p className="truncate text-xs text-slate-600">{word.ko}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

function TopicDetail({ topic, onClose }: { topic: WordbookTopic; onClose: () => void }) {
  const [flash, setFlash] = useState(false);
  if (flash) return <TopicFlashcards topic={topic} onClose={() => setFlash(false)} />;
  const main = topic.words.filter((word) => word.source !== 'related');
  const related = topic.words.filter((word) => word.source === 'related');
  return (
    <section className="space-y-3" aria-label="주제별 단어 묶음">
      <div className="flex items-center justify-between gap-2">
        <button type="button" className="text-sm text-slate-500" onClick={onClose}>← 주제별 단어</button>
        <span className="text-xs text-slate-500">{topic.words.length}단어</span>
      </div>
      <div>
        <h2 className="text-base font-bold">{topic.titleKo}</h2>
        <p lang="ja" className="text-xs text-slate-500">{topic.titleJa}</p>
      </div>
      <TopicWordGroup title="본문 단어" words={main} />
      <TopicWordGroup title="함께 외울 확장 단어" words={related} />
      <button type="button" className="w-full rounded-xl bg-brand px-4 py-3 font-semibold text-white" onClick={() => setFlash(true)}>
        플래시카드로 묶음 암기 ({topic.words.length}단어)
      </button>
    </section>
  );
}

function TopicFlashcards({ topic, onClose }: { topic: WordbookTopic; onClose: () => void }) {
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const word = topic.words[index];
  if (!word) return null;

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
    <section className="space-y-3" aria-label="주제별 단어 묶음 암기">
      <div className="flex items-center justify-between gap-2">
        <button type="button" className="text-sm text-slate-500" onClick={onClose}>← 주제별 단어</button>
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
            <p className="text-lg font-semibold">{word.ko}</p>
            {word.pos && <p className="text-xs text-slate-500">{word.pos}</p>}
            {word.example && <p lang="ja" className="font-hanzi text-sm">{word.example}</p>}
            {word.exampleKo && <p className="text-xs text-slate-500">{word.exampleKo}</p>}
            <Link to={`/lesson/${word.lessonId}`} className="inline-block text-xs text-brand underline">이 단어가 나온 과 보기</Link>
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

export default function WordbookView() {
  const [book, setBook] = useState<Wordbook | null>(null);
  const [tab, setTab] = useState<Tab>('basic');
  const [query, setQuery] = useState('');
  const [vol, setVol] = useState(1);
  const [topic, setTopic] = useState<WordbookTopic | null>(null);

  useEffect(() => { void loadWordbook().then(setBook); }, []);
  const volumes = useMemo(() => [...new Set(book?.topics.map((item) => item.vol) ?? [])], [book]);
  const topics = useMemo(() => book?.topics.filter((item) => item.vol === vol) ?? [], [book, vol]);
  const basic = useMemo(() => {
    const q = query.trim().toLowerCase();
    const rows = book?.major ?? [];
    const filtered = q ? rows.filter((word) => `${word.term} ${word.reading} ${word.ko} ${(word.senses ?? []).join(' ')}`.toLowerCase().includes(q)) : rows;
    return q ? filtered : filtered.slice(0, 200);
  }, [book, query]);

  return (
    <div className="space-y-4">
      <div role="tablist" aria-label="단어장 보기" className="grid grid-cols-2 gap-1.5">
        <button type="button" role="tab" aria-selected={tab === 'basic'} onClick={() => { setTab('basic'); setTopic(null); }} className={`rounded-lg px-3 py-2 text-sm font-semibold ${tab === 'basic' ? 'bg-brand text-white' : 'border border-slate-200 bg-white text-slate-600'}`}>기본 단어</button>
        <button type="button" role="tab" aria-selected={tab === 'topics'} onClick={() => { setTab('topics'); setTopic(null); }} className={`rounded-lg px-3 py-2 text-sm font-semibold ${tab === 'topics' ? 'bg-brand text-white' : 'border border-slate-200 bg-white text-slate-600'}`}>주제별 단어</button>
      </div>

      {tab === 'basic' && (
        <section className="space-y-3" aria-label="기본 단어">
          <label className="block">
            <span className="sr-only">단어 검색</span>
            <span className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2">
              <Icon name="search" size={18} className="text-slate-400" />
              <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="일본어·읽기·한국어 검색" className="min-w-0 flex-1 bg-transparent text-sm outline-none" />
            </span>
          </label>
          <p className="text-xs text-slate-500">{query ? `${basic.length}개 검색` : `전체 ${book?.unique ?? 0}개 중 상위 ${Math.min(200, book?.major.length ?? 0)}개 · 검색으로 전체 보기`}</p>
          <ul className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
            {basic.map((word) => <WordRow key={word.term} word={word} />)}
          </ul>
        </section>
      )}

      {tab === 'topics' && !topic && (
        <section className="space-y-3" aria-label="주제별 단어">
          <p className="text-xs text-slate-500">과별 주제 묶음을 고르면 플래시카드로 묶음 암기합니다.</p>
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
                      <span className="block text-sm font-semibold">{item.no}. {item.titleKo}</span>
                      <span lang="ja" className="block truncate text-xs text-slate-500">{item.titleJa} · {item.words.length}단어 · 묶음 암기</span>
                    </span>
                    <Icon name="chevronRight" size={18} className="text-slate-400" />
                  </span>
                  <span className="mt-1 block truncate text-xs text-slate-400">{item.words.map((word) => word.term).join(' · ')}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {tab === 'topics' && topic && <TopicDetail topic={topic} onClose={() => setTopic(null)} />}
    </div>
  );
}
