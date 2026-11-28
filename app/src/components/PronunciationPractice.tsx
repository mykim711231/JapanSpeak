import { useMemo, useState } from 'react';
import Icon from './Icon';
import { EXCEPTIONS } from '../lib/kana';
import { MINIMAL_PAIRS, MORA_WORDS } from '../lib/pronunciation';
import { speakAsync, stopSpeak } from '../lib/tts';
import { useShadowing } from '../hooks/useShadowing';
import type { StudyLine } from '../lib/studyContent';

export type PracticeMode = 'pairs' | 'mora' | 'record';

function shuffleIndex(length: number, current = -1) {
  if (length < 2) return 0;
  let next = Math.floor(Math.random() * length);
  if (next === current) next = (next + 1) % length;
  return next;
}

function MinimalPairs() {
  const [index, setIndex] = useState(0);
  const [target, setTarget] = useState<'a' | 'b'>('a');
  const [choice, setChoice] = useState<'a' | 'b' | null>(null);
  const pair = MINIMAL_PAIRS[index];

  const play = (side: 'a' | 'b') => void speakAsync(pair[side]);
  const next = () => {
    setIndex((value) => shuffleIndex(MINIMAL_PAIRS.length, value));
    setTarget(Math.random() < 0.5 ? 'a' : 'b');
    setChoice(null);
  };

  return (
    <section className="space-y-3">
      <p className="text-sm text-slate-600">두 표현의 차이를 듣고, 실제로 들린 쪽을 고르세요.</p>
      <div className="rounded-2xl border border-slate-200 bg-white p-4 text-center">
        <p className="text-xs text-slate-500">다음 중 들린 표현은?</p>
        <button type="button" onClick={() => play(target)} className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-brand px-4 py-2 text-sm font-semibold text-white">
          <Icon name="speaker" size={16} /> 다시 듣기
        </button>
        <div className="mt-4 grid grid-cols-2 gap-2">
          {(['a', 'b'] as const).map((side) => (
            <button key={side} type="button" disabled={choice !== null} onClick={() => setChoice(side)}
              className={`rounded-xl border px-3 py-3 text-sm font-semibold ${choice === null ? 'border-slate-200 bg-white' : side === target ? 'border-green-600 bg-green-50' : side === choice ? 'border-red-400 bg-red-50' : 'border-slate-200 bg-white opacity-60'}`}>
              <span lang="ja" className="block text-lg">{pair[side]}</span>
              <span className="block text-xs text-slate-500">{side === 'a' ? pair.aKo : pair.bKo}</span>
            </button>
          ))}
        </div>
        {choice !== null && (
          <div className="mt-3 space-y-2">
            <p className={`text-sm font-semibold ${choice === target ? 'text-green-700' : 'text-red-700'}`}>{choice === target ? '정답입니다.' : `다시 들어 보세요. 정답은 ${target === 'a' ? pair.a : pair.b}입니다.`}</p>
            <button type="button" onClick={next} className="rounded-full bg-brand px-4 py-2 text-sm font-semibold text-white">다음 문제</button>
          </div>
        )}
      </div>
    </section>
  );
}

function MoraCount() {
  const [index, setIndex] = useState(0);
  const [choice, setChoice] = useState<number | null>(null);
  const item = MORA_WORDS[index];

  return (
    <section className="space-y-3">
      <p className="text-sm text-slate-600">ん·っ·장음도 한 모라입니다. 단어를 듣고 모라 수를 고르세요.</p>
      <div className="rounded-2xl border border-slate-200 bg-white p-4 text-center">
        <p lang="ja" className="font-hanzi text-3xl font-semibold">{item.word}</p>
        <p className="mt-1 text-xs text-slate-500">{item.ko}</p>
        <button type="button" onClick={() => void speakAsync(item.word)} className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-brand"><Icon name="speaker" size={15} /> 듣기</button>
        <div className="mt-4 grid grid-cols-5 gap-1.5">
          {[2, 3, 4, 5, 6].map((count) => (
            <button key={count} type="button" disabled={choice !== null} onClick={() => setChoice(count)}
              className={`rounded-xl border py-2 text-sm font-semibold ${choice === null ? 'border-slate-200 bg-white' : count === item.count ? 'border-green-600 bg-green-50' : count === choice ? 'border-red-400 bg-red-50' : 'border-slate-200 bg-white opacity-60'}`}>
              {count}
            </button>
          ))}
        </div>
        {choice !== null && (
          <div className="mt-3 space-y-2">
            <p className={`text-sm font-semibold ${choice === item.count ? 'text-green-700' : 'text-red-700'}`}>{choice === item.count ? '정답입니다.' : `정답은 ${item.count}모라입니다.`}</p>
            <button type="button" onClick={() => { setIndex((value) => shuffleIndex(MORA_WORDS.length, value)); setChoice(null); }} className="rounded-full bg-brand px-4 py-2 text-sm font-semibold text-white">다음 단어</button>
          </div>
        )}
      </div>
    </section>
  );
}

function RecordCompare() {
  const lines = useMemo<StudyLine[]>(() => EXCEPTIONS.flatMap((rule) => rule.examples.slice(0, 1).map((example) => ({
    verse: { zh: example.ja, pinyin: '', ko: example.ko, chunks: [] },
    source: 'dialog' as const,
    section: rule.title,
  }))).slice(0, 8), []);
  const shadow = useShadowing(lines, stopSpeak);

  return (
    <section className="space-y-3">
      <p className="text-sm text-slate-600">원문을 듣고 녹음한 뒤, 내 소리와 원문을 번갈아 들으며 비교하세요.</p>
      {!shadow.canRecord ? <p role="alert" className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-800">이 브라우저에서는 녹음을 사용할 수 없어요. 원문 듣기로만 연습할 수 있습니다.</p> : (
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => void shadow.checkMicrophone()} className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-sm font-semibold"><Icon name="mic" size={15} /> 마이크 확인</button>
          {shadow.micPermission === 'granted' && <span className="text-xs text-brand">마이크 사용 가능</span>}
        </div>
      )}
      {shadow.error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{shadow.error}</p>}
      <ul className="space-y-2">
        {lines.map((line, index) => {
          const capturing = shadow.capture?.index === index;
          const playing = shadow.playback?.index === index;
          const clip = shadow.clips[index];
          return (
            <li key={line.section} className="space-y-2 rounded-xl border border-slate-200 bg-white p-3">
              <p className="text-xs text-slate-500">{line.section}</p>
              <p lang="ja" className="font-hanzi text-lg">{line.verse.zh}</p>
              <p className="text-xs text-slate-500">{line.verse.ko}</p>
              <div className="flex flex-wrap gap-1.5">
                <button type="button" disabled={!!shadow.capture} onClick={() => void shadow.play(index, 'original')} className="rounded-full border border-slate-200 px-2.5 py-1 text-xs font-semibold"><Icon name="speaker" size={13} /> 원문</button>
                {shadow.canRecord && (capturing ? (
                  <button type="button" onClick={shadow.stopRecording} className="rounded-full border border-red-400 px-2.5 py-1 text-xs font-semibold text-red-700"><Icon name="stop" size={13} /> 녹음 끝</button>
                ) : (
                  <button type="button" disabled={!!shadow.capture} onClick={() => void shadow.startRecording(index)} className="rounded-full border border-slate-200 px-2.5 py-1 text-xs font-semibold"><Icon name="mic" size={13} /> 녹음</button>
                ))}
                <button type="button" disabled={!clip || !!shadow.capture} onClick={() => void shadow.play(index, 'mine')} className="rounded-full border border-slate-200 px-2.5 py-1 text-xs font-semibold disabled:opacity-40"><Icon name="play" size={13} /> 내 소리</button>
                <button type="button" disabled={!clip || !!shadow.capture} onClick={() => void shadow.play(index, 'compare')} className="rounded-full border border-slate-200 px-2.5 py-1 text-xs font-semibold disabled:opacity-40"><Icon name="repeat" size={13} /> 비교</button>
              </div>
              {playing && <p className="text-xs text-brand">{shadow.playback?.part === 'mine' ? '내 소리 재생 중' : '원문 재생 중'}</p>}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export default function PronunciationPractice({ mode }: { mode: PracticeMode }) {
  if (mode === 'pairs') return <MinimalPairs />;
  if (mode === 'mora') return <MoraCount />;
  return <RecordCompare />;
}
