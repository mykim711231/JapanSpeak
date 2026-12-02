import { useEffect, useMemo, useState } from 'react';
import Icon from './Icon';
import { loadWordbook, type Wordbook, type WordbookTopic } from '../lib/wordbook';
import AudioButton from './AudioButton';
import WordEntryDetails from './WordEntryDetails';

const groupKindLabel: Record<string, string> = {
  meaning: '의미', nuance: '뉘앙스', synonym: '유의어', antonym: '반의어',
  related: '연관어', confusable: '혼동어', situation: '상황',
};

type WordbookGroup = NonNullable<WordbookTopic['groups']>[number];

function TopicWordGroup({ group }: { group: WordbookGroup }) {
  if (!group.words.length) return null;
  return (
    <section className="space-y-1.5">
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="text-xs font-bold text-brand">{group.title} <span className="font-normal text-slate-400">({group.words.length})</span></h3>
        {group.kind && <span className="rounded-full bg-brand-50 px-2 py-0.5 text-[10px] font-semibold text-brand">{groupKindLabel[group.kind] ?? group.kind}</span>}
      </div>
      {group.description && <p className="text-[11px] text-slate-500">{group.description}</p>}
      <ul className="space-y-2">
        {group.words.map((word) => (
          <li key={word.term} className="rounded-xl border border-slate-200 bg-white p-3">
            <div className="flex items-center gap-2">
              <AudioButton text={word.term} kind="word" />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-baseline gap-x-2">
                  <b lang="ja" className="font-hanzi text-base">{word.term}</b>
                  {word.reading && <span lang="ja" className="text-xs text-slate-500">{word.reading}</span>}
                  {word.pos && <span className="text-[10px] text-slate-400">{word.pos}</span>}
                </div>
                {word.nuance && <p className="mt-1 text-[11px] font-medium text-brand">{word.nuance}</p>}
              </div>
            </div>
            <WordEntryDetails word={word} compact />
          </li>
        ))}
      </ul>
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
    <section className="space-y-3" aria-label="묶음 단어 암기">
      <div className="flex items-center justify-between gap-2">
        <button type="button" className="text-sm text-slate-500" onClick={onClose}>← 묶음 단어</button>
        <span className="text-xs text-slate-500">{index + 1}/{topic.words.length}</span>
      </div>
      <div className="rounded-2xl border border-slate-200 bg-white p-5 text-center shadow-sm">
        <p className="text-xs text-slate-500">{topic.titleKo} · {topic.titleJa}</p>
        {word.source === 'related' && <span className="mt-1 inline-block rounded-full bg-brand-50 px-2 py-0.5 text-[10px] font-semibold text-brand">확장 단어</span>}
        <p lang="ja" className="mt-4 font-hanzi text-5xl font-bold">{word.term}</p>
        {word.reading && <p className="mt-2 text-sm text-slate-500">{word.reading}</p>}
        <AudioButton text={word.term} kind="word" className="mx-auto mt-3" />
        {revealed && (
          <div className="mt-5 border-t border-slate-100 pt-4 text-left">
            <WordEntryDetails word={word} />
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
      {groups.map((group) => <TopicWordGroup key={group.title} group={group} />)}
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
