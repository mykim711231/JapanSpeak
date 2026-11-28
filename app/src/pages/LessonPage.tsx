import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { loadLesson, loadMeta } from '../lib/contentLoader';
import { loadWordbook, type WordbookTopic, type WordbookWord } from '../lib/wordbook';
import { speak } from '../lib/tts';
import ChunkCard from '../components/ChunkCard';
import GrammarText from '../components/GrammarText';
import Icon from '../components/Icon';
import HanText from '../components/HanText';
import { hasRubySource } from '../lib/furigana';
import { useSettingsStore } from '../stores/useSettingsStore';
import { useProgressStore } from '../stores/useProgressStore';
import { useLessonPlayback } from '../hooks/useLessonPlayback';
import { usePlaybackFollow } from '../hooks/usePlaybackFollow';
import { DIALOG_PASSES, LISTENING_GUIDE, LISTENING_PASSES, VOCAB_GUIDE, VOCAB_PASSES } from '../lib/learningListening';
import { isBasicMode } from '../lib/compatibility';
import type { DialogSection, Lesson, LessonMeta } from '../types/lesson';

type Tab = 'basic' | 'applied' | 'phrases' | 'vocab' | 'topic' | 'notes';
const TABS: [Tab, string][] = [
  ['basic', '기본 대화'],
  ['applied', '응용 대화'],
  ['phrases', '핵심 문장'],
  ['vocab', '주요 단어'],
  ['topic', '묶음 단어'],
  ['notes', '회화 노트'],
];
const TAB_LABELS: Record<Tab, string> = Object.fromEntries(TABS) as Record<Tab, string>;
const isTab = (value: string | null): value is Tab => !!value && TABS.some(([key]) => key === value);

const chip = (on: boolean) =>
  `px-3 py-1 rounded-full text-sm border ${
    on ? 'bg-brand text-white border-brand' : 'border-slate-300 text-slate-600'
  }`;

const card = 'rounded-2xl border border-slate-200 bg-white p-4';

export default function LessonPage() {
  const { id = '' } = useParams();
  const [lesson, setLesson] = useState<Lesson | null | undefined>(undefined);
  const [meta, setMeta] = useState<LessonMeta[]>([]);
  const [sp] = useSearchParams();
  const [tab, setTab] = useState<Tab>(() => (isTab(sp.get('tab')) ? sp.get('tab') as Tab : 'basic'));
  const [topic, setTopic] = useState<WordbookTopic | null>(null);
  const settings = useSettingsStore();
  const { showZh, showPinyin, showKo, showMeaningUnits, toggle } = settings;
  const { done, markDone, markUndone, setLast } = useProgressStore();
  const basic = isBasicMode();
  const basicDialog = lesson?.dialogs.find((d) => d.title.includes('기본 대화')) ?? lesson?.dialogs[0];
  const appliedDialog = lesson?.dialogs.find((d) => d.title.includes('응용 대화'));
  const basicVerses = basicDialog?.turns.map((turn) => turn.verse) ?? lesson?.text ?? [];
  const appliedVerses = appliedDialog?.turns.map((turn) => turn.verse) ?? [];
  const phraseVerses = (lesson?.patterns ?? []).flatMap((group) => group.examples);
  const vocabVerses = (lesson?.vocab ?? []).map((v) => ({ zh: v.zh, pinyin: v.pinyin, ko: v.ko, chunks: [] }));
  const topicGroups = topic?.groups?.length ? topic.groups : topic ? [{ title: '함께 외울 확장 단어', words: topic.words }] : [];
  const topicWordOrder = topicGroups.flatMap((group) => group.words);
  const topicVerses = topicWordOrder.map((word) => ({ zh: word.term, pinyin: word.reading, ko: word.ko, chunks: [] }));
  const versesByTab: Record<Tab, typeof basicVerses> = {
    basic: basicVerses, applied: appliedVerses, phrases: phraseVerses,
    vocab: vocabVerses, topic: topicVerses, notes: [],
  };
  const playableVerses = versesByTab[tab];
  const passList = tab === 'vocab' || tab === 'topic' ? VOCAB_PASSES : tab === 'basic' || tab === 'applied' ? DIALOG_PASSES : LISTENING_PASSES;
  const playback = useLessonPlayback(playableVerses, `${id}:${tab}`, passList);
  const { playing, step, pass, display, passLabel, completed, play, stop: stopAll } = playback;
  const learning = pass !== null;
  const follow = usePlaybackFollow(playing, `${id}:${tab}`, !!lesson);
  const caption = display ?? { showZh, showPinyin, showKo };
  const passCount = passList.length;
  const tabLabel = TAB_LABELS[tab];
  const canPlay = playableVerses.length > 0;
  const showPos = caption.showZh || caption.showPinyin || caption.showKo;
  const selectTab = (next: Tab): void => {
    if (next === tab) return;
    stopAll();
    setTab(next);
  };

  useEffect(() => {
    const requested = sp.get('tab');
    if (isTab(requested)) setTab(requested);
  }, [sp]);

  useEffect(() => {
    void loadMeta().then(setMeta);
  }, []);

  useEffect(() => {
    let active = true;
    setLesson(undefined);
    loadLesson(id).then((l) => {
      if (!active) return;
      setLesson(l ?? null);
      if (l) setLast(l.id);
    });
    return () => {
      active = false;
    };
  }, [id, setLast]);

  useEffect(() => {
    if (!lesson) { setTopic(null); return; }
    let active = true;
    void loadWordbook().then((book) => {
      if (active) setTopic(book.topics.find((item) => item.id === lesson.id) ?? null);
    });
    return () => { active = false; };
  }, [lesson]);

  if (lesson === undefined) return <main className="p-4">불러오는 중…</main>;
  if (lesson === null) {
    return (
      <main className="p-4">
        과를 찾을 수 없습니다.{' '}
        <Link to="/path" className="text-brand">
          목록으로
        </Link>
      </main>
    );
  }

  const idx = meta.findIndex((m) => m.id === id);
  const prev = idx > 0 ? meta[idx - 1] : undefined;
  const next = idx >= 0 ? meta[idx + 1] : undefined;
  const topicIndex = new Map(topicWordOrder.map((word, index) => [word.term, index]));

  const renderTopicWords = (words: WordbookWord[]) => (
    <ul className="space-y-2">
      {words.map((word) => {
        const index = topicIndex.get(word.term) ?? -1;
        return (
          <li key={word.term} data-playback-line={index} aria-current={index === playing ? 'true' : undefined}
            className={`${card} !p-3 ${index === playing ? 'border-brand bg-brand-50 ring-1 ring-brand' : ''}`}>
            <div className="flex items-center gap-2">
              <button type="button" aria-label={`${word.term} 듣기`} onClick={() => { if (learning) stopAll(); void speak(word.term); }}
                className="grid h-8 w-8 flex-none place-items-center rounded-full bg-brand-50 text-brand">
                <Icon name="speaker" size={14} />
              </button>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-baseline gap-x-2">
                  {caption.showZh && <HanText zh={word.term} ruby={caption.showPinyin} />}
                  {caption.showPinyin && !hasRubySource(word.term) && <span lang="ja" className="reading-pinyin text-sm">{word.reading}</span>}
                  {showPos && <span className="text-xs text-slate-500">{word.pos}</span>}
                </div>
                {caption.showKo && <p className="truncate text-xs text-slate-600">{word.ko}</p>}
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );

  const renderDialog = (dialog: DialogSection | undefined, showSituation: boolean) => {
    if (!dialog) return <p className="text-sm text-slate-500">대화가 아직 없어요.</p>;
    let line = 0;
    return (
      <>
        {showSituation && lesson.situation.length > 0 && (
          <section className={card}>
            <h2 className="font-bold text-sm text-brand mb-2">状況 · 상황</h2>
            <ul className="space-y-1 text-sm text-slate-700">
              {lesson.situation.map((text, index) => <li key={index}>{text}</li>)}
            </ul>
          </section>
        )}
        <section>
          <h2 className="font-bold text-sm text-brand mb-2">{dialog.title}</h2>
          {dialog.turns.map((turn, index) => {
            const indexInTab = line++;
            return (
              <div key={index} data-playback-line={indexInTab} aria-current={indexInTab === playing ? 'true' : undefined}
                className={indexInTab === playing ? 'ring-2 ring-brand rounded-xl' : ''}>
                <ChunkCard verse={turn.verse} speaker={`${turn.speaker}:`} display={display} onBeforeSpeak={stopAll} />
              </div>
            );
          })}
        </section>
      </>
    );
  };

  return (
    <main ref={follow.readingRef} className="p-4 pb-24 space-y-4">
      <Link to="/path" className="text-sm text-slate-500">
        ← 학습 경로
      </Link>

      <header>
        <p className="text-xs text-brand font-semibold">오늘의 대화</p>
        <h1 className="text-xl font-bold mt-1">
          {lesson.no}. <span lang="ja" className="font-hanzi">{lesson.titleZh}</span>
        </h1>
        <div className="text-sm text-slate-600">
          <span lang="zh-Latn-pinyin" className="reading-pinyin">{lesson.titlePinyin}</span> · {lesson.titleKo}
        </div>
      </header>

      <div ref={follow.controlsRef} role="group" aria-label="학습 도구" className="sticky z-20 flex flex-wrap items-center gap-2 bg-paper py-1">
        {!basic && (
          <Link to={`/daily?id=${lesson.id}`} className="inline-flex items-center gap-1.5 rounded-full bg-brand text-white text-sm font-semibold px-3 py-1">
            <Icon name="timer" size={14} /> 10분 데일리
          </Link>
        )}
        {!basic && (
          <Link to={`/lesson/${lesson.id}/mastery?source=all`} className="inline-flex items-center gap-1.5 rounded-full bg-brand text-white text-sm font-semibold px-3 py-1">
            <Icon name="target" size={14} /> 심화 학습
          </Link>
        )}
        {canPlay && (
          <button
            type="button"
            disabled={!playableVerses.length}
            aria-pressed={learning}
            onClick={() => { if (learning) stopAll(); else void play('learning'); }}
            className="inline-flex items-center gap-1.5 rounded-full border border-brand text-brand text-sm font-semibold px-3 py-1 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <Icon name={learning ? 'stop' : 'repeat'} size={14} /> {learning ? '학습 듣기 멈추기' : `${tabLabel} ${passCount}회 학습 듣기`}
          </button>
        )}
        {canPlay && (
          <button
            type="button"
            disabled={!playableVerses.length}
            onClick={() => { if (playing >= 0 && !learning) stopAll(); else void play('once', { withKo: true }); }}
            className="inline-flex items-center gap-1.5 rounded-full border border-brand text-brand text-sm font-semibold px-3 py-1 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <Icon name={playing >= 0 && !learning ? 'stop' : 'play'} size={14} /> {playing >= 0 && !learning ? '멈추기' : `${tabLabel} 전체 듣기`}
          </button>
        )}
        <button type="button" aria-pressed={!!done[id]} onClick={() => done[id] ? markUndone(id) : markDone(id)}
          className={`ml-auto rounded-full border px-3 py-1 text-sm font-semibold ${done[id] ? 'border-brand bg-brand text-white' : 'border-brand text-brand'}`}>
          {done[id] ? '완료됨' : '학습 완료'}
        </button>
        {playing >= 0 && (
          <span role="status" className="basis-full rounded-lg border border-brand bg-white px-3 py-1.5 text-xs text-brand">
            {learning ? `${(pass ?? 0) + 1}/${passCount}회 · ${passLabel} · ` : '재생 중 '}
            {(learning ? step : playing) + 1}/{playableVerses.length}{tab === 'vocab' || tab === 'topic' ? '단어' : '문장'}
          </span>
        )}
      </div>
      {completed && <p role="status" className="text-sm text-brand">{passCount}회 학습 듣기를 마쳤어요. 기존 표시 설정으로 돌아왔어요.</p>}
      <p className="text-xs text-slate-500">
        {canPlay
          ? `${tab === 'vocab' || tab === 'topic' ? VOCAB_GUIDE : LISTENING_GUIDE} 매회 선택한 ${tabLabel} 전체를 듣고, 종료하면 기존 표시 설정으로 돌아와요.`
          : '이 탭은 읽기용입니다. 복습·듣고 답하기는 학습 화면에서 이용하세요.'}
      </p>

      <div role="tablist" aria-label="레슨 영역" className="flex gap-1 overflow-x-auto overflow-y-hidden border-b border-slate-200">
        {TABS.map(([key, label]) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={tab === key}
            onClick={() => selectTab(key)}
            className={`-mb-px whitespace-nowrap border-b-2 px-3 py-2 text-sm font-semibold ${tab === key ? 'border-brand text-brand' : 'border-transparent text-slate-500'}`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap gap-2">
        <button type="button" disabled={learning} aria-pressed={caption.showZh} className={chip(caption.showZh)} onClick={() => toggle('showZh')}>일본어</button>
        <button type="button" disabled={learning} aria-pressed={caption.showPinyin} className={chip(caption.showPinyin)} onClick={() => toggle('showPinyin')}>요미가나</button>
        <button type="button" disabled={learning} aria-pressed={caption.showKo} className={chip(caption.showKo)} onClick={() => toggle('showKo')}>한글</button>
        {tab !== 'vocab' && tab !== 'topic' && (
          <button type="button" aria-pressed={showMeaningUnits} className={chip(showMeaningUnits)} onClick={() => toggle('showMeaningUnits')}>의미단위</button>
        )}
      </div>

      {tab === 'basic' && renderDialog(basicDialog, true)}
      {tab === 'applied' && renderDialog(appliedDialog, false)}

      {tab === 'vocab' && lesson.vocab.length > 0 && (
        <section>
          <h2 className="font-bold text-sm text-brand mb-2">主要単語 · 주요 단어</h2>
          <ul className="space-y-2">
            {lesson.vocab.map((v, i) => (
              <li
                key={i}
                data-playback-line={i}
                aria-current={i === playing ? 'true' : undefined}
                className={`${card} !p-3 ${i === playing ? 'ring-2 ring-brand' : ''}`}
              >
                <div className="flex items-start gap-2">
                  <button
                    type="button"
                    aria-label={`${v.zh} 듣기`}
                    onClick={() => { if (learning) stopAll(); void speak(v.zh); }}
                    className="shrink-0 w-9 h-9 rounded-full bg-brand text-white flex items-center justify-center"
                  >
                    <Icon name="speaker" size={16} />
                  </button>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-baseline gap-2">
                      {caption.showZh && <HanText zh={v.zh} ruby={caption.showPinyin} />}
                      {caption.showPinyin && !hasRubySource(v.zh) && <span lang="zh-Latn-pinyin" className="reading-pinyin text-sm">{v.pinyin}</span>}
                      {showPos && <span className="text-xs text-slate-500">{v.pos}</span>}
                    </div>
                    {caption.showKo && <p className="text-sm text-slate-800 mt-0.5">{v.ko}</p>}
                    {v.hanjaNote && <p className="text-xs text-slate-500 mt-1">{v.hanjaNote}</p>}
                    {v.exZh && (caption.showZh || caption.showPinyin || caption.showKo) && (
                      <div className="mt-2 rounded-lg bg-brand-50 px-2 py-2">
                        <button
                          type="button"
                          aria-label="예문 듣기"
                          onClick={() => { if (learning) stopAll(); void speak(v.exZh!); }}
                          className="float-right text-brand"
                        >
                          <Icon name="speaker" size={14} />
                        </button>
                        {caption.showZh && <HanText zh={v.exZh} ruby={caption.showPinyin} />}
                        <div className="text-xs text-slate-500">
                          {caption.showPinyin && <span lang="zh-Latn-pinyin" className="reading-pinyin">{v.exPinyin}</span>}
                          {caption.showKo && v.exKo && <> · {v.exKo}</>}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {tab === 'phrases' && (
        <section>
          <h2 className="font-bold text-sm text-brand mb-2">핵심 문장</h2>
          {lesson.patterns.length === 0 ? <p className="text-sm text-slate-500">핵심 문장이 아직 없어요.</p> : (
            <div className="space-y-2">
              {(() => {
                let line = 0;
                return lesson.patterns.map((group, index) => (
                  <article key={index} className={card}>
                    <h3 className="font-semibold">{group.title}</h3>
                    <div className="mt-2">
                      {group.examples.map((verse, exampleIndex) => {
                        const indexInTab = line++;
                        return (
                          <div key={exampleIndex} data-playback-line={indexInTab}
                            aria-current={indexInTab === playing ? 'true' : undefined}
                            className={indexInTab === playing ? 'ring-2 ring-brand rounded-xl' : ''}>
                            <ChunkCard verse={verse} display={display} onBeforeSpeak={stopAll} />
                          </div>
                        );
                      })}
                    </div>
                  </article>
                ));
              })()}
            </div>
          )}
        </section>
      )}

      {tab === 'topic' && (
        <section>
          <div className="mb-2 flex items-center justify-between gap-2">
            <h2 className="font-bold text-sm text-brand">묶음 단어</h2>
            <Link to="/dictionary" className="text-xs text-brand underline">단어장에서 묶음 암기</Link>
          </div>
          <p className="mb-2 text-xs text-slate-500">{topic ? `${topic.themeKo || topic.titleKo} · ${topic.titleKo} · ${topic.titleJa}` : '주제 단어를 불러오는 중…'}</p>
          {topic ? (
            <div className="space-y-3">
              {topicGroups.map((group) => (
                <div key={group.title}>
                  <h3 className="mb-1 text-xs font-bold text-brand">{group.title} ({group.words.length})</h3>
                  {renderTopicWords(group.words)}
                </div>
              ))}
            </div>
          ) : <p className="text-sm text-slate-500">주제 단어를 불러오는 중…</p>}
        </section>
      )}

      {tab === 'notes' && (
        <section className={card}>
          <h2 className="font-bold text-sm text-brand mb-2">実際の会話ノート · 회화 노트</h2>
          {lesson.notes.length === 0 ? <p className="text-sm text-slate-500">회화 노트가 아직 없어요.</p> : (
            <ul className="space-y-1 text-sm text-slate-700">
              {lesson.notes.map((note, index) => (
                <li key={index}>· <GrammarText text={note.text} readings={note.readings} showPinyin={caption.showPinyin} /></li>
              ))}
            </ul>
          )}
          <Link to={`/lesson/${lesson.id}/practice`} className="mt-3 inline-block text-sm font-semibold text-brand underline">학습에서 복습 · 듣고 답하기</Link>
        </section>
      )}

      <nav className="flex items-center justify-between gap-3 pt-4 border-t border-slate-200">
        {prev ? (
          <Link to={`/lesson/${prev.id}`} className="rounded-full border border-slate-200 px-4 py-2 text-sm">
            ← 이전
          </Link>
        ) : <span />}
        <Link to="/path" className="text-sm text-slate-500 underline">목차</Link>
        {next ? (
          <Link to={`/lesson/${next.id}`} className="rounded-full bg-brand text-white px-4 py-2 text-sm font-semibold">
            다음 →
          </Link>
        ) : <span />}
      </nav>
    </main>
  );
}
