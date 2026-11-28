import { useEffect, useMemo, useRef, useState } from 'react';
import { onPlaybackExit } from '../lib/playbackLifecycle';
import { Link } from 'react-router-dom';
import HanText from '../components/HanText';
import Icon from '../components/Icon';
import { loadVol } from '../lib/contentLoader';
import { hasRubySource } from '../lib/furigana';
import { speakAsync } from '../lib/tts';
import type { Lesson } from '../types/lesson';
import { flashcardIsDue, useFlashcardStore } from '../stores/useFlashcardStore';
import { useSettingsStore } from '../stores/useSettingsStore';

type Direction = 'ja-ko' | 'ko-ja' | 'mixed';
type Deck = 'due' | 'all';
type Kind = 'word' | 'example' | 'phrase' | 'dialog';
type Flashcard = {
  id: string;
  kind: Kind;
  ja: string;
  reading: string;
  ko: string;
  lessonId: string;
  lessonTitle: string;
  theme: string;
  pos?: string;
  speaker?: string;
  example?: string;
  exampleKo?: string;
};

const KIND_LABELS: Record<Kind, string> = { word: '단어', example: '예문', phrase: '핵심 문장', dialog: '대화' };

function buildCards(lessons: Lesson[]): Flashcard[] {
  const out: Flashcard[] = [];
  for (const lesson of lessons) {
    const seen = new Set<string>();
    const word = (term: string, reading: string, pos: string, ko: string, suffix: string, example = '', exampleKo = '') => {
      if (!term || seen.has(term)) return;
      seen.add(term);
      out.push({ id: `w:${lesson.id}:${suffix}`, kind: 'word', ja: term, reading, ko, pos, lessonId: lesson.id, lessonTitle: lesson.titleKo, theme: lesson.titleKo, example, exampleKo });
    };
    lesson.vocab.forEach((entry, index) => word(entry.zh, entry.pinyin, entry.pos, entry.ko, `v${index}`, entry.exZh ?? '', entry.exKo ?? ''));
    (lesson.topicWords ?? []).forEach((entry, index) => word(entry.zh, entry.pinyin, '묶음 단어', entry.ko, `t${index}`));
    lesson.vocab.forEach((entry, index) => {
      if (!entry.exZh || !entry.exKo) return;
      out.push({ id: `e:${lesson.id}:${index}`, kind: 'example', ja: entry.exZh, reading: '', ko: entry.exKo, lessonId: lesson.id, lessonTitle: lesson.titleKo, theme: entry.zh });
    });
    lesson.patterns.forEach((pattern, groupIndex) => pattern.examples.forEach((verse, index) => {
      out.push({ id: `p:${lesson.id}:${groupIndex}:${index}`, kind: 'phrase', ja: verse.zh, reading: verse.pinyin, ko: verse.ko, lessonId: lesson.id, lessonTitle: lesson.titleKo, theme: pattern.title });
    }));
    lesson.dialogs.forEach((dialog, dialogIndex) => dialog.turns.forEach((turn, index) => {
      out.push({ id: `d:${lesson.id}:${dialogIndex}:${index}`, kind: 'dialog', ja: turn.verse.zh, reading: turn.verse.pinyin, ko: turn.verse.ko, lessonId: lesson.id, lessonTitle: lesson.titleKo, theme: dialog.title, speaker: turn.speaker });
    }));
  }
  return out;
}

export default function FlashcardsPage() {
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [scope, setScope] = useState<number | 'all'>(1);
  const [deck, setDeck] = useState<Deck>('due');
  const [direction, setDirection] = useState<Direction>('ja-ko');
  const [kindFilter, setKindFilter] = useState<Kind | 'all'>('all');
  const [cursor, setCursor] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [sessionDeck, setSessionDeck] = useState<Flashcard[]>([]);
  const [stats, setStats] = useState({ correct: 0, wrong: 0 });
  const cardState = useFlashcardStore((state) => state.cards);
  const ensure = useFlashcardStore((state) => state.ensure);
  const gradeCard = useFlashcardStore((state) => state.grade);
  const autoPlay = useSettingsStore((state) => state.flashcardAutoPlay);

  useEffect(() => {
    let active = true;
    setLessons([]);
    const volumes = scope === 'all' ? [1, 2, 3, 4, 5, 6, 7, 8] : [scope];
    void Promise.all(volumes.map(loadVol)).then((rows) => { if (active) setLessons(rows.flat()); });
    return () => { active = false; };
  }, [scope]);

  const allCards = useMemo(() => buildCards(lessons), [lessons]);
  const typeCards = useMemo(() => allCards.filter((card) => kindFilter === 'all' || card.kind === kindFilter), [allCards, kindFilter]);
  const due = useMemo(() => typeCards.filter((card) => flashcardIsDue(cardState[card.id])), [typeCards, cardState]);
  const mainDeck = deck === 'due' ? due : typeCards;
  const mainRef = useRef<Flashcard[]>([]);
  mainRef.current = mainDeck;

  useEffect(() => { ensure(typeCards.map((card) => card.id)); }, [typeCards, ensure]);
  useEffect(() => {
    setSessionDeck(mainRef.current);
    setCursor(0);
    setRevealed(false);
    setStats({ correct: 0, wrong: 0 });
  }, [lessons, scope, deck, kindFilter]);

  const current = sessionDeck[cursor];
  const finished = sessionDeck.length > 0 && cursor >= sessionDeck.length;
  const effectiveDirection: Direction = direction === 'mixed'
    ? cursor % 2 === 0 ? 'ja-ko' : 'ko-ja'
    : direction;

  const autoPlayKey = current
    ? `${current.id}:${effectiveDirection === 'ko-ja' ? (revealed ? 'revealed' : 'hidden') : 'ready'}`
    : '';
  useEffect(() => {
    if (!autoPlay || !current) return;
    if (effectiveDirection === 'ko-ja' && !revealed) return;
    const timer = window.setTimeout(() => { if (!document.hidden) void speakAsync(current.ja); }, 250);
    const release = onPlaybackExit(() => window.clearTimeout(timer));
    return () => { release(); window.clearTimeout(timer); };
  }, [autoPlay, autoPlayKey]);

  const restart = () => {
    setSessionDeck(mainRef.current);
    setCursor(0);
    setRevealed(false);
    setStats({ correct: 0, wrong: 0 });
  };

  const grade = (known: boolean) => {
    if (!current) return;
    gradeCard(current.id, known);
    setStats((value) => ({ correct: value.correct + (known ? 1 : 0), wrong: value.wrong + (known ? 0 : 1) }));
    setRevealed(false);
    setCursor((value) => value + 1);
  };


  const front = current && (current.kind === 'word' ? (
    effectiveDirection === 'ja-ko' ? (
      <>
        <div className="mt-5 flex items-center justify-center gap-2">
          <HanText zh={current.ja} ruby />
          <button type="button" aria-label="발음 듣기" onClick={() => void speakAsync(current.ja)} className="text-brand"><Icon name="speaker" size={18} /></button>
        </div>
        {current.reading && current.reading !== current.ja && !hasRubySource(current.ja) && <p className="mt-2 text-sm text-slate-500">{current.reading}</p>}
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
              <HanText zh={current.ja} ruby />
              <button type="button" aria-label="발음 듣기" onClick={() => void speakAsync(current.ja)} className="text-brand"><Icon name="speaker" size={18} /></button>
            </div>
            {current.reading && current.reading !== current.ja && !hasRubySource(current.ja) && <p className="mt-1 text-sm text-slate-500">{current.reading}</p>}
            {current.example && <p lang="ja" className="mt-2 font-hanzi text-sm text-slate-600">{current.example}</p>}
          </div>
        )}
      </>
    )
  ) : (
    effectiveDirection === 'ja-ko' ? (
      <>
        <div className="mt-5 flex items-center justify-center gap-2">
          <HanText zh={current.ja} ruby />
          <button type="button" aria-label="발음 듣기" onClick={() => void speakAsync(current.ja)} className="text-brand"><Icon name="speaker" size={18} /></button>
        </div>
        {current.reading && current.reading !== current.ja && !hasRubySource(current.ja) && <p className="mt-2 text-sm text-slate-500">{current.reading}</p>}
        {revealed && <p className="mt-4 text-base text-slate-800">{current.ko}</p>}
      </>
    ) : (
      <>
        <p className="mt-5 text-base font-medium text-slate-900">{current.ko}</p>
        {revealed && (
          <div className="mt-4">
            <div className="flex items-center justify-center gap-2">
              <HanText zh={current.ja} ruby />
              <button type="button" aria-label="발음 듣기" onClick={() => void speakAsync(current.ja)} className="text-brand"><Icon name="speaker" size={18} /></button>
            </div>
            {current.reading && current.reading !== current.ja && !hasRubySource(current.ja) && <p className="mt-1 text-sm text-slate-500">{current.reading}</p>}
          </div>
        )}
      </>
    )
  ));

  return (
    <main className="mx-auto max-w-xl space-y-4 p-4 pb-28">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-bold">플래시카드</h1>
          <p className="mt-1 text-sm text-slate-600">단어·핵심 문장·대화를 카드로 확인하세요.</p>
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

      <div className="flex flex-wrap gap-2">
        <button type="button" aria-pressed={kindFilter === 'all'} onClick={() => setKindFilter('all')}
          className={`rounded-full border px-3 py-1.5 text-xs font-semibold ${kindFilter === 'all' ? 'border-brand bg-brand-50 text-brand' : 'border-slate-200 bg-white text-slate-500'}`}>전체</button>
        {(Object.keys(KIND_LABELS) as Kind[]).map((kind) => (
          <button key={kind} type="button" aria-pressed={kindFilter === kind} onClick={() => setKindFilter(kind)}
            className={`rounded-full border px-3 py-1.5 text-xs font-semibold ${kindFilter === kind ? 'border-brand bg-brand-50 text-brand' : 'border-slate-200 bg-white text-slate-500'}`}>
            {KIND_LABELS[kind]}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={() => setDeck('due')} aria-pressed={deck === 'due'}
          className={`rounded-full border px-3 py-1.5 text-sm font-semibold ${deck === 'due' ? 'border-brand bg-brand text-white' : 'border-slate-200 bg-white text-slate-600'}`}>복습 대상 ({due.length})</button>
        <button type="button" onClick={() => setDeck('all')} aria-pressed={deck === 'all'}
          className={`rounded-full border px-3 py-1.5 text-sm font-semibold ${deck === 'all' ? 'border-brand bg-brand text-white' : 'border-slate-200 bg-white text-slate-600'}`}>전체 ({typeCards.length})</button>
        <button type="button" onClick={() => setDirection(direction === 'ja-ko' ? 'ko-ja' : direction === 'ko-ja' ? 'mixed' : 'ja-ko')}
          className="ml-auto inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-sm font-semibold text-slate-600">
          <Icon name="repeat" size={14} /> {direction === 'ja-ko' ? '日→韓' : direction === 'ko-ja' ? '韓→日' : '혼합'}
        </button>
      </div>

      <p className="text-xs text-slate-500">진행 {Math.min(cursor, sessionDeck.length)}/{sessionDeck.length} · 정답 {stats.correct} · 다시 {stats.wrong}</p>

      {lessons.length === 0 && <p className="text-sm text-slate-500">카드를 불러오는 중…</p>}

      {lessons.length > 0 && !finished && current && (
        <section className="space-y-3" aria-label="플래시카드">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm">
            <p className="text-xs text-slate-500">{KIND_LABELS[current.kind]} · {current.lessonTitle} · {current.theme}{current.speaker ? ` · ${current.speaker}` : ''}</p>
            {front}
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

      {lessons.length > 0 && finished && (
        <section className="rounded-2xl border border-slate-200 bg-white p-6 text-center">
          <p className="font-semibold">세션 완료</p>
          <p className="mt-1 text-sm text-slate-500">정답 {stats.correct} · 다시 {stats.wrong}</p>
          <button type="button" onClick={restart} className="mt-4 rounded-full bg-brand px-5 py-2.5 font-semibold text-white">다시 시작</button>
        </section>
      )}

      {lessons.length > 0 && !finished && !current && <p className="text-sm text-slate-500">선택한 범위에 카드가 없어요.</p>}
    </main>
  );
}
