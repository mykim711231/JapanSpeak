import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import HanText from '../components/HanText';
import Icon from '../components/Icon';
import { hasRubySource } from '../lib/furigana';
import { speakAsync } from '../lib/tts';
import { loadWordbook, type Wordbook, type WordbookWord } from '../lib/wordbook';
import { flashcardIsDue, useFlashcardStore } from '../stores/useFlashcardStore';

type Direction = 'ja-ko' | 'ko-ja' | 'mixed';
type Deck = 'due' | 'all';

export default function FlashcardsPage() {
  const [book, setBook] = useState<Wordbook | null>(null);
  const [scope, setScope] = useState<number | 'all'>(1);
  const [deck, setDeck] = useState<Deck>('due');
  const [direction, setDirection] = useState<Direction>('ja-ko');
  const [cursor, setCursor] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [sessionDeck, setSessionDeck] = useState<WordbookWord[]>([]);
  const [stats, setStats] = useState({ correct: 0, wrong: 0 });
  const cardState = useFlashcardStore((state) => state.cards);
  const ensure = useFlashcardStore((state) => state.ensure);
  const gradeCard = useFlashcardStore((state) => state.grade);

  useEffect(() => { void loadWordbook().then(setBook); }, []);

  const scoped = useMemo(() => (book?.major ?? []).filter((word) => scope === 'all' || word.vol === scope), [book, scope]);
  const due = useMemo(() => scoped.filter((word) => flashcardIsDue(cardState[word.term])), [scoped, cardState]);
  const mainDeck = deck === 'due' ? due : scoped;
  const mainRef = useRef<WordbookWord[]>([]);
  mainRef.current = mainDeck;

  useEffect(() => { ensure(scoped.map((word) => word.term)); }, [scoped, ensure]);
  useEffect(() => {
    setSessionDeck(mainRef.current);
    setCursor(0);
    setRevealed(false);
    setStats({ correct: 0, wrong: 0 });
  }, [book, scope, deck]);

  const current = sessionDeck[cursor];
  const finished = sessionDeck.length > 0 && cursor >= sessionDeck.length;
  const effectiveDirection: Direction = direction === 'mixed'
    ? cursor % 2 === 0 ? 'ja-ko' : 'ko-ja'
    : direction;

  const restart = () => {
    setSessionDeck(mainRef.current);
    setCursor(0);
    setRevealed(false);
    setStats({ correct: 0, wrong: 0 });
  };

  const grade = (known: boolean) => {
    if (!current) return;
    gradeCard(current.term, known);
    setStats((value) => ({ correct: value.correct + (known ? 1 : 0), wrong: value.wrong + (known ? 0 : 1) }));
    setRevealed(false);
    setCursor((value) => value + 1);
  };

  return (
    <main className="mx-auto max-w-xl space-y-4 p-4 pb-28">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-bold">단어 플래시카드</h1>
          <p className="mt-1 text-sm text-slate-600">일본어와 한국어를 오가며 단어를 확인하세요.</p>
        </div>
        <Link to="/study" className="text-sm text-slate-500">학습</Link>
      </div>

      <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="범위 선택">
        {[1, 2, 3, 4, 5, 6, 7, 8].map((vol) => (
          <button key={vol} type="button" role="tab" aria-selected={scope === vol} onClick={() => setScope(vol)}
            className={`rounded-full border px-3 py-1.5 text-xs font-semibold ${scope === vol ? 'border-brand bg-brand text-white' : 'border-slate-200 bg-white text-slate-600'}`}>Vol.{vol}</button>
        ))}
        <button type="button" role="tab" aria-selected={scope === 'all'} onClick={() => setScope('all')}
          className={`rounded-full border px-3 py-1.5 text-xs font-semibold ${scope === 'all' ? 'border-brand bg-brand text-white' : 'border-slate-200 bg-white text-slate-600'}`}>전체</button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={() => setDeck('due')} aria-pressed={deck === 'due'}
          className={`rounded-full border px-3 py-1.5 text-sm font-semibold ${deck === 'due' ? 'border-brand bg-brand text-white' : 'border-slate-200 bg-white text-slate-600'}`}>복습 대상 ({due.length})</button>
        <button type="button" onClick={() => setDeck('all')} aria-pressed={deck === 'all'}
          className={`rounded-full border px-3 py-1.5 text-sm font-semibold ${deck === 'all' ? 'border-brand bg-brand text-white' : 'border-slate-200 bg-white text-slate-600'}`}>전체 ({scoped.length})</button>
        <button type="button" onClick={() => setDirection(direction === 'ja-ko' ? 'ko-ja' : direction === 'ko-ja' ? 'mixed' : 'ja-ko')}
          className="ml-auto inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-sm font-semibold text-slate-600">
          <Icon name="repeat" size={14} /> {direction === 'ja-ko' ? '日→韓' : direction === 'ko-ja' ? '韓→日' : '혼합'}
        </button>
      </div>

      <p className="text-xs text-slate-500">진행 {Math.min(cursor, sessionDeck.length)}/{sessionDeck.length} · 정답 {stats.correct} · 다시 {stats.wrong}</p>

      {!book && <p className="text-sm text-slate-500">단어를 불러오는 중…</p>}

      {book && !finished && current && (
        <section className="space-y-3" aria-label="플래시카드">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm">
            <p className="text-xs text-slate-500">{current.theme || `Vol.${current.vol}`} · {current.pos}</p>
            {effectiveDirection === 'ja-ko' ? (
              <>
                <div className="mt-5 flex items-center justify-center gap-2">
                  <HanText zh={current.term} ruby />
                  <button type="button" aria-label="발음 듣기" onClick={() => void speakAsync(current.term)} className="text-brand"><Icon name="speaker" size={18} /></button>
                </div>
                {current.reading && current.reading !== current.term && !hasRubySource(current.term) && <p className="mt-2 text-sm text-slate-500">{current.reading}</p>}
                {revealed && (
                  <div className="mt-5 border-t border-slate-100 pt-4">
                    <p className="text-xl font-semibold text-slate-900">{current.ko}</p>
                    {current.example && <p lang="ja" className="mt-2 font-hanzi text-sm text-slate-600">{current.example}</p>}
                    {current.exampleKo && <p className="text-xs text-slate-500">{current.exampleKo}</p>}
                  </div>
                )}
              </>
            ) : (
              <>
                <p className="mt-5 text-xl font-semibold text-slate-900">{current.ko}</p>
                {revealed && (
                  <div className="mt-5 border-t border-slate-100 pt-4">
                    <div className="flex items-center justify-center gap-2">
                      <HanText zh={current.term} ruby />
                      <button type="button" aria-label="발음 듣기" onClick={() => void speakAsync(current.term)} className="text-brand"><Icon name="speaker" size={18} /></button>
                    </div>
                    {current.reading && current.reading !== current.term && !hasRubySource(current.term) && <p className="mt-1 text-sm text-slate-500">{current.reading}</p>}
                    {current.example && <p lang="ja" className="mt-2 font-hanzi text-sm text-slate-600">{current.example}</p>}
                  </div>
                )}
              </>
            )}
          </div>
          {!revealed ? (
            <button type="button" className="w-full rounded-xl bg-brand px-4 py-3 font-semibold text-white" onClick={() => setRevealed(true)}>뜻 보기</button>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              <button type="button" className="rounded-xl border border-slate-200 bg-white px-4 py-3 font-semibold" onClick={() => grade(false)}>다시</button>
              <button type="button" className="rounded-xl bg-brand px-4 py-3 font-semibold text-white" onClick={() => grade(true)}>알았어요</button>
            </div>
          )}
        </section>
      )}

      {book && finished && (
        <section className="rounded-2xl border border-slate-200 bg-white p-6 text-center">
          <p className="font-semibold">세션 완료</p>
          <p className="mt-1 text-sm text-slate-500">정답 {stats.correct} · 다시 {stats.wrong}</p>
          <button type="button" onClick={restart} className="mt-4 rounded-full bg-brand px-5 py-2.5 font-semibold text-white">다시 시작</button>
        </section>
      )}

      {book && !finished && !current && <p className="text-sm text-slate-500">선택한 범위에 카드가 없어요.</p>}
      {book && sessionDeck.length === 0 && !finished && <p className="text-sm text-slate-500">복습 대상이 없습니다. `전체`를 선택해 주세요.</p>}
    </main>
  );
}
