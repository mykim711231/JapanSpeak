import { useEffect, useMemo, useState } from 'react';
import { onPlaybackExit } from '../lib/playbackLifecycle';
import { Link, useSearchParams } from 'react-router-dom';
import HanText from '../components/HanText';
import LessonRange from '../components/LessonRange';
import { useLessonRange } from '../hooks/useLessonRange';
import Icon from '../components/Icon';
import { loadVol } from '../lib/contentLoader';
import { LESSON_TABS, type LessonTab } from '../lib/studyContent';
import { lessonDialogues } from '../lib/lessonDialogues';
import { topicGroups } from '../lib/studyMemory';
import { loadWordbook, type Wordbook } from '../lib/wordbook';
import { hasRubySource } from '../lib/furigana';
import { speakAsync, speakDialogueB, stopSpeak } from '../lib/tts';
import type { Lesson } from '../types/lesson';
import { flashcardIsDue, useFlashcardStore } from '../stores/useFlashcardStore';
import { useSettingsStore } from '../stores/useSettingsStore';

type Direction = 'ja-ko' | 'ko-ja' | 'mixed';
type Deck = 'due' | 'all';
type Kind = 'word' | 'example' | 'phrase' | 'dialog';
type Flashcard = {
  id: string;
  kind: Kind;
  sources: Set<LessonTab>;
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

const speakCard = (card: Flashcard) => (card.speaker === 'B' ? speakDialogueB(card.ja) : speakAsync(card.ja));

function buildCards(lessons: Lesson[], book: Wordbook | null): Flashcard[] {
  const out: Flashcard[] = [];
  for (const lesson of lessons) {
    const seen = new Map<string, Flashcard>();
    const word = (source: 'vocab' | 'memory', term: string, reading: string, pos: string, ko: string, suffix: string, example = '', exampleKo = '') => {
      if (!term) return;
      const existing = seen.get(term);
      if (existing) {
        existing.sources.add(source);
        return;
      }
      const card: Flashcard = { id: 'w:' + lesson.id + ':' + suffix, kind: 'word', sources: new Set([source]), ja: term, reading, ko, pos, lessonId: lesson.id, lessonTitle: lesson.titleKo, theme: lesson.titleKo, example, exampleKo };
      seen.set(term, card);
      out.push(card);
    };
    lesson.vocab.forEach((entry, index) =>
      word('vocab', entry.zh, entry.pinyin, entry.pos, entry.ko, 'v' + index, entry.exZh, entry.exKo));
    const oldTopicIndices = new Map<string, number>();
    (lesson.topicWords ?? []).forEach(({ zh }, index) => { if (!oldTopicIndices.has(zh)) oldTopicIndices.set(zh, index); });
    const topic = book?.topics.find((item) => item.id === lesson.id);
    if (topic) {
      for (const group of topicGroups(topic)) {
        for (const entry of group.words) {
          const oldIndex = oldTopicIndices.get(entry.term);
          const suffix = oldIndex === undefined ? 'group:' + entry.term : 't' + oldIndex;
          word('memory', entry.term, entry.reading, entry.pos, entry.ko, suffix, entry.example, entry.exampleKo);
        }
      }
    } else {
      (lesson.topicWords ?? []).forEach((entry, index) => word('memory', entry.zh, entry.pinyin, '', entry.ko, 't' + index));
    }
    lesson.vocab.forEach((entry, index) => {
      if (!entry.exZh || !entry.exKo) return;
      out.push({ id: `e:${lesson.id}:${index}`, kind: 'example', sources: new Set(['vocab']), ja: entry.exZh, reading: '', ko: entry.exKo, lessonId: lesson.id, lessonTitle: lesson.titleKo, theme: entry.zh });
    });
    const dialogues = lessonDialogues(lesson);
    const indices = { required: 0, expanded: 0 };
    lesson.patterns.forEach((pattern, groupIndex) => pattern.examples.forEach((verse, index) => {
      const kind = pattern.title.includes('필수') ? 'required' : 'expanded';
      const source = dialogues.placements.get(kind + '-' + indices[kind]++)?.tab ?? 'basic';
      out.push({ id: `p:${lesson.id}:${groupIndex}:${index}`, kind: 'phrase', sources: new Set([source]), ja: verse.zh, reading: verse.pinyin, ko: verse.ko, lessonId: lesson.id, lessonTitle: lesson.titleKo, theme: pattern.title });
    }));
    lesson.dialogs.forEach((dialog, dialogIndex) => dialog.turns.forEach((turn, index) => {
      out.push({ id: `d:${lesson.id}:${dialogIndex}:${index}`, kind: 'dialog', sources: new Set([dialogues.basic.includes(dialog) ? 'basic' : 'applied']), ja: turn.verse.zh, reading: turn.verse.pinyin, ko: turn.verse.ko, lessonId: lesson.id, lessonTitle: lesson.titleKo, theme: dialog.title, speaker: turn.speaker });
    }));
  }
  return out;
}

export default function FlashcardsPage() {
  const [params] = useSearchParams();
  const requestedId = params.get('id');
  const range = useLessonRange(requestedId, 'volume');
  const [loaded, setLoaded] = useState<{ scope: typeof range.scope; cards: Flashcard[] } | null>(null);
  const [failedScope, setFailedScope] = useState<typeof range.scope | null>(null);
  const cards = loaded?.scope === range.scope ? loaded.cards : null;
  const failed = range.failed || failedScope === range.scope;
  const [deck, setDeck] = useState<Deck>('due');
  const [direction, setDirection] = useState<Direction>('ja-ko');
  const [sources, setSources] = useState<LessonTab[]>(() => LESSON_TABS.map(({ value }) => value));
  const [cursor, setCursor] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [sessionDeck, setSessionDeck] = useState<Flashcard[]>([]);
  const [stats, setStats] = useState({ correct: 0, wrong: 0 });
  const cardState = useFlashcardStore((state) => state.cards);
  const ensure = useFlashcardStore((state) => state.ensure);
  const gradeCard = useFlashcardStore((state) => state.grade);
  const autoPlay = useSettingsStore((state) => state.flashcardAutoPlay);

  useEffect(() => {
    const scope = range.scope;
    setFailedScope(null);
    if (!scope.length) return;
    let active = true;
    const volumes = [...new Set(scope.map(({ vol }) => vol))];
    void (async () => {
      const [books, book] = await Promise.all([Promise.all(volumes.map(loadVol)), loadWordbook().catch(() => null)]);
      if (books.some((volume) => !volume.length)) throw new Error('교재를 불러오지 못했어요.');
      const lessons = books.flat().filter((lesson) => range.selected.has(lesson.id));
      if (active) setLoaded({ scope, cards: buildCards(lessons, book) });
    })().catch(() => { if (active) setFailedScope(scope); });
    return () => { active = false; };
  }, [range.scope, range.selected]);

  const typeCards = useMemo(() => (cards ?? []).filter((card) => sources.some((source) => card.sources.has(source))), [cards, sources]);
  const due = useMemo(() => typeCards.filter((card) => flashcardIsDue(cardState[card.id])), [typeCards, cardState]);
  const mainDeck = deck === 'due' ? due : typeCards;

  useEffect(() => { ensure(typeCards.map((card) => card.id)); }, [typeCards, ensure]);
  useEffect(() => { restart([]); }, [typeCards, deck]);

  const current = cards ? sessionDeck[cursor] : undefined;
  const finished = sessionDeck.length > 0 && cursor >= sessionDeck.length;
  const effectiveDirection: Direction = direction === 'mixed'
    ? cursor % 2 === 0 ? 'ja-ko' : 'ko-ja'
    : direction;

  const autoPlayKey = current
    ? `${current.id}:${effectiveDirection === 'ko-ja' ? (revealed ? 'revealed' : 'hidden') : 'ready'}`
    : '';
  useEffect(() => {
    const shouldSpeak = autoPlay && current && (effectiveDirection !== 'ko-ja' || revealed);
    const timer = shouldSpeak ? window.setTimeout(() => { if (!document.hidden) void speakCard(current); }, 250) : undefined;
    const release = onPlaybackExit(() => window.clearTimeout(timer));
    return () => { release(); window.clearTimeout(timer); stopSpeak(); };
  }, [autoPlay, autoPlayKey]);

  const restart = (next: Flashcard[]) => {
    setSessionDeck(next);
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
          <button type="button" aria-label="발음 듣기" onClick={() => void speakCard(current)} className="text-brand"><Icon name="speaker" size={18} /></button>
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
              <button type="button" aria-label="발음 듣기" onClick={() => void speakCard(current)} className="text-brand"><Icon name="speaker" size={18} /></button>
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
          <button type="button" aria-label="발음 듣기" onClick={() => void speakCard(current)} className="text-brand"><Icon name="speaker" size={18} /></button>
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
              <button type="button" aria-label="발음 듣기" onClick={() => void speakCard(current)} className="text-brand"><Icon name="speaker" size={18} /></button>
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
          <p className="mt-1 text-sm text-slate-600">대화와 단어를 카드로 복습해요.</p>
        </div>
        <Link to="/study" className="text-sm text-slate-500">학습</Link>
      </div>

      {range.lessons.length > 0 && (
        <LessonRange lessons={range.lessons} selected={range.selected} onChange={(next) => {
          stopSpeak();
          restart([]);
          range.setSelected(next);
        }} />
      )}
      <div className="flex flex-wrap gap-2" role="group" aria-label="카드 종류">
        {LESSON_TABS.map(({ value, label }) => {
          const selected = sources.includes(value);
          return (
            <button key={value} type="button" aria-pressed={selected}
              aria-disabled={selected && sources.length === 1 ? true : undefined}
              onClick={() => setSources((current) => current.includes(value)
                ? current.length > 1 ? current.filter((source) => source !== value) : current
                : [...current, value])}
              className={'rounded-full border px-3 py-1.5 text-sm font-semibold ' + (selected ? 'border-brand bg-brand text-white' : 'border-slate-200 bg-white text-slate-600')}>{label}</button>
          );
        })}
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

      {failed && <p className="text-sm text-slate-600">교재를 불러오지 못했어요. 연결 상태를 확인하고 다시 열어 주세요.</p>}
      {!failed && (range.loading || (range.scope.length > 0 && !cards)) && <p className="text-sm text-slate-500">카드를 불러오는 중…</p>}
      {range.lessons.length > 0 && (!range.scope.length || cards) && !sessionDeck.length && (
        <button type="button" disabled={!mainDeck.length} onClick={() => restart(mainDeck)} className="rounded-full bg-brand px-4 py-2 font-semibold text-white disabled:opacity-40">복습 시작</button>
      )}

      {!finished && current && (
        <section className="space-y-3" aria-label="플래시카드">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm">
            <p className="text-xs text-slate-500">{LESSON_TABS.filter(({ value }) => sources.includes(value) && current.sources.has(value)).map(({ label }) => label).join(' / ')} · {current.lessonTitle} · {current.theme}{current.speaker ? ` · ${current.speaker}` : ''}</p>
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

      {cards && finished && (
        <section className="rounded-2xl border border-slate-200 bg-white p-6 text-center">
          <p className="font-semibold">세션 완료</p>
          <p className="mt-1 text-sm text-slate-500">정답 {stats.correct} · 다시 {stats.wrong}</p>
          <button type="button" disabled={!mainDeck.length} onClick={() => restart(mainDeck)} className="mt-4 rounded-full bg-brand px-5 py-2.5 font-semibold text-white disabled:opacity-40">다시 시작</button>
        </section>
      )}

      {range.lessons.length > 0 && !range.scope.length && <p role="status" className="text-sm text-slate-500">복습할 과를 선택해 주세요.</p>}
      {cards && !mainDeck.length && !sessionDeck.length && <p role="status" className="text-sm text-slate-500">{deck === 'due' && typeCards.length ? '복습 대상 카드가 없어요.' : '선택한 범위에 카드가 없어요.'}</p>}
    </main>
  );
}
