import { useEffect, useMemo, useRef, useState } from 'react';
import Icon from '../components/Icon';
import { speakAsync, stopSpeak } from '../lib/tts';
import { DAKUTEN, EXCEPTIONS, HIRAGANA, KATAKANA, KATAKANA_DAKUTEN, QUIZ_KANA, YOON, type KanaCell, type KanaRow } from '../lib/kana';

type Tab = 'hiragana' | 'katakana' | 'practice' | 'exceptions';
type Question = { answer: KanaCell; options: string[]; answerIndex: number };

const TABS: { value: Tab; label: string }[] = [
  { value: 'hiragana', label: '히라가나' },
  { value: 'katakana', label: '가타카나' },
  { value: 'practice', label: '연습' },
  { value: 'exceptions', label: '발음 규칙' },
];

const shuffle = <T,>(items: T[]) => [...items].sort(() => Math.random() - 0.5);

function makeQuestion(): Question {
  const answer = QUIZ_KANA[Math.floor(Math.random() * QUIZ_KANA.length)];
  const options = shuffle([
    answer.romaji,
    ...shuffle(QUIZ_KANA.filter((item) => item.romaji !== answer.romaji).map((item) => item.romaji)).slice(0, 3),
  ]);
  return { answer, options, answerIndex: options.indexOf(answer.romaji) };
}

function KanaTable({ rows, title, active, onPlayRow, onPlayItem }: { rows: KanaRow[]; title: string; active?: string | null; onPlayRow?: (items: KanaCell[]) => void; onPlayItem?: (item: KanaCell) => void }) {
  return (
    <section className="space-y-2" aria-label={title}>
      <h2 className="text-sm font-bold text-brand">{title}</h2>
      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
        <table className="w-full min-w-[26rem] border-collapse text-center">
          <tbody>
            {rows.map((row) => (
              <tr key={row.label} className="border-b border-slate-100 last:border-0">
                <th scope="row" className="w-14 bg-slate-50 px-1 py-2 text-xs font-semibold text-slate-500">
                  <button type="button" onClick={() => onPlayRow?.(row.cells.filter((item): item is KanaCell => !!item))} aria-label={`${row.label} 전체 듣기`} className="inline-flex items-center gap-0.5 rounded px-1 py-1 hover:text-brand">
                    {row.label}<Icon name="speaker" size={11} />
                  </button>
                </th>
                {row.cells.map((item, index) => (
                  <td key={`${row.label}-${index}`} className="p-1">
                    {item ? (
                      <button
                        type="button"
                        onClick={() => onPlayItem ? onPlayItem(item) : void speakAsync(item.kana)}
                        aria-label={`${item.kana} ${item.romaji} ${item.ko}`}
                        className={`min-h-14 w-full rounded-xl px-1 py-1.5 hover:bg-brand-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand ${active === item.kana ? 'bg-brand-50 ring-2 ring-brand' : ''}`}
                      >
                        <span lang="ja" className="block font-hanzi text-xl font-semibold">{item.kana}</span>
                        <span className="flex items-center justify-center gap-0.5 text-[10px] uppercase tracking-wide text-slate-500">{item.romaji}<Icon name="speaker" size={9} /></span>
                        <span className="block text-[10px] text-slate-400">{item.ko}</span>
                      </button>
                    ) : <span className="block min-h-14" />}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-slate-500">글자를 누르면 바로, 행 이름을 누르면 그 행을 차례로 읽어 줍니다.</p>
    </section>
  );
}

function Practice() {
  const [question, setQuestion] = useState<Question>(makeQuestion);
  const [chosen, setChosen] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [count, setCount] = useState(0);

  const next = () => {
    setQuestion(makeQuestion());
    setChosen(null);
  };

  const pick = (index: number) => {
    if (chosen !== null) return;
    setChosen(index);
    setCount((value) => value + 1);
    if (index === question.answerIndex) setScore((value) => value + 1);
  };

  return (
    <section className="space-y-3" aria-label="가나 발음 연습">
      <div className="rounded-2xl border border-slate-200 bg-white p-4 text-center">
        <p className="text-xs text-slate-500">이 글자의 로마자는?</p>
        <p lang="ja" className="my-2 font-hanzi text-5xl font-bold">{question.answer.kana}</p>
        <button type="button" className="text-sm text-brand underline" onClick={() => void speakAsync(question.answer.kana)}>발음 듣기</button>
      </div>
      <div className="grid grid-cols-2 gap-2">
        {question.options.map((option, index) => {
          const state = chosen === null ? 'border-slate-200 bg-white' : index === question.answerIndex ? 'border-green-600 bg-green-50' : index === chosen ? 'border-red-500 bg-red-50' : 'border-slate-200 bg-white opacity-60';
          return <button key={option} type="button" disabled={chosen !== null} onClick={() => pick(index)} className={`rounded-xl border px-3 py-3 text-sm font-semibold ${state}`}>{option}</button>;
        })}
      </div>
      {chosen !== null && (
        <div role="status" className="space-y-2 text-sm">
          <p>{chosen === question.answerIndex ? '정답입니다.' : `아쉬워요. 정답은 ${question.answer.romaji}입니다.`}</p>
          <button type="button" className="rounded-full bg-brand px-4 py-2 font-semibold text-white" onClick={next}>다음 글자 <Icon name="chevronRight" size={14} /></button>
        </div>
      )}
      <p className="text-center text-xs text-slate-500">{count ? `${score}/${count} 정답` : '10문제를 목표로 연습해 보세요.'}</p>
    </section>
  );
}

export default function KanaPage() {
  const [tab, setTab] = useState<Tab>('hiragana');
  const [playing, setPlaying] = useState(false);
  const [active, setActive] = useState<string | null>(null);
  const playToken = useRef(0);
  const rows = useMemo(() => tab === 'katakana' ? KATAKANA : HIRAGANA, [tab]);
  const allItems = useMemo(() => {
    if (tab === 'hiragana') return [...HIRAGANA, ...DAKUTEN].flatMap((row) => row.cells).filter((item): item is KanaCell => !!item).concat(YOON);
    if (tab === 'katakana') return [...KATAKANA, ...KATAKANA_DAKUTEN].flatMap((row) => row.cells).filter((item): item is KanaCell => !!item);
    return [];
  }, [tab]);

  const stop = () => {
    playToken.current += 1;
    stopSpeak();
    setPlaying(false);
    setActive(null);
  };
  const playItems = async (items: KanaCell[]) => {
    if (!items.length) return;
    const token = ++playToken.current;
    setPlaying(true);
    for (const item of items) {
      if (token !== playToken.current) return;
      setActive(item.kana);
      await speakAsync(item.kana);
      if (token !== playToken.current) return;
      await new Promise((resolve) => setTimeout(resolve, 120));
    }
    if (token === playToken.current) { setPlaying(false); setActive(null); }
  };
  useEffect(() => () => { playToken.current += 1; stopSpeak(); }, []);
  const selectTab = (value: Tab) => { stop(); setTab(value); };

  return (
    <main className="space-y-4 p-4 pb-28">
      <div>
        <h1 className="text-xl font-bold">가나 발음표</h1>
        <p className="mt-1 text-sm text-slate-600">히라가나·가타카나를 소리와 함께 익히고, 발음 규칙과 예외를 확인하세요.</p>
      </div>

      <div role="tablist" aria-label="가나 보기" className="grid grid-cols-4 gap-1.5">
        {TABS.map((item) => (
          <button
            key={item.value}
            type="button"
            role="tab"
            aria-selected={tab === item.value}
            onClick={() => selectTab(item.value)}
            className={`rounded-lg px-2 py-2 text-sm font-semibold ${tab === item.value ? 'bg-brand text-white' : 'border border-slate-200 bg-white text-slate-600'}`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {(tab === 'hiragana' || tab === 'katakana') && (
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => playing ? stop() : void playItems(allItems)} className="inline-flex items-center gap-1.5 rounded-full border border-brand px-3 py-1.5 text-sm font-semibold text-brand">
            <Icon name={playing ? 'stop' : 'speaker'} size={15} /> {playing ? '멈추기' : `${tab === 'hiragana' ? '히라가나' : '가타카나'} 전체 듣기`}
          </button>
          <span className="text-xs text-slate-500">{active ? `${active} 재생 중` : `${allItems.length}글자 · 행 이름을 누르면 행별 듣기`}</span>
        </div>
      )}

      {tab === 'hiragana' && <KanaTable rows={rows} title="히라가나 기본표" active={active} onPlayRow={(items) => void playItems(items)} onPlayItem={(item) => void playItems([item])} />}
      {tab === 'katakana' && <KanaTable rows={rows} title="가타카나 기본표" active={active} onPlayRow={(items) => void playItems(items)} onPlayItem={(item) => void playItems([item])} />}
      {tab === 'practice' && <Practice />}
      {tab === 'exceptions' && (
        <section className="space-y-3" aria-label="가나 예외 규칙">
          <h2 className="text-sm font-bold text-brand">발음 규칙과 예외</h2>
          {EXCEPTIONS.map((item) => (
            <article key={item.title} className="rounded-2xl border border-slate-200 bg-white p-4 space-y-2">
              <h3 className="font-semibold">{item.title}</h3>
              <p className="text-sm text-slate-600">{item.body}</p>
              <ul className="space-y-1 text-sm">
                {item.examples.map((example) => (
                  <li key={example.ja} className="flex items-center justify-between gap-3">
                    <button type="button" onClick={() => void speakAsync(example.ja)} className="inline-flex items-center gap-1 text-left" aria-label={`${example.ja} 듣기`}>
                      <Icon name="speaker" size={13} className="text-brand" /><span lang="ja">{example.ja}</span>
                    </button>
                    <span className="text-xs text-slate-500">{example.ko}</span>
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </section>
      )}

      {tab !== 'practice' && tab !== 'exceptions' && (
        <>
          <KanaTable rows={(tab === 'katakana' ? KATAKANA_DAKUTEN : DAKUTEN).map((row) => ({ label: row.label, cells: row.cells }))} title="탁음·반탁음" active={active} onPlayRow={(items) => void playItems(items)} onPlayItem={(item) => void playItems([item])} />
          <section className="space-y-2">
            <h2 className="text-sm font-bold text-brand">요음</h2>
            <div className="flex flex-wrap gap-2">
              {YOON.map((item) => (
                <button key={item.kana} type="button" onClick={() => void playItems([item])} className={`rounded-xl border px-3 py-2 text-center hover:bg-brand-50 ${active === item.kana ? 'border-brand bg-brand-50 ring-2 ring-brand' : 'border-slate-200 bg-white'}`}>
                  <span lang="ja" className="block font-hanzi text-lg font-semibold">{item.kana}</span>
                  <span className="block text-[10px] uppercase text-slate-500">{item.romaji}</span>
                </button>
              ))}
            </div>
          </section>
        </>
      )}
    </main>
  );
}
