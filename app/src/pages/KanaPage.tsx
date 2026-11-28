import { useMemo, useState } from 'react';
import Icon from '../components/Icon';
import { speakAsync } from '../lib/tts';
import { DAKUTEN, EXCEPTIONS, HIRAGANA, KATAKANA, KATAKANA_DAKUTEN, QUIZ_KANA, YOON, type KanaCell, type KanaRow } from '../lib/kana';

type Tab = 'hiragana' | 'katakana' | 'practice' | 'exceptions';
type Question = { answer: KanaCell; options: string[]; answerIndex: number };

const TABS: { value: Tab; label: string }[] = [
  { value: 'hiragana', label: '히라가나' },
  { value: 'katakana', label: '가타카나' },
  { value: 'practice', label: '연습' },
  { value: 'exceptions', label: '예외' },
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

function KanaTable({ rows, title }: { rows: KanaRow[]; title: string }) {
  return (
    <section className="space-y-2" aria-label={title}>
      <h2 className="text-sm font-bold text-brand">{title}</h2>
      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
        <table className="w-full min-w-[26rem] border-collapse text-center">
          <tbody>
            {rows.map((row) => (
              <tr key={row.label} className="border-b border-slate-100 last:border-0">
                <th scope="row" className="w-14 bg-slate-50 px-2 py-2 text-xs font-semibold text-slate-500">{row.label}</th>
                {row.cells.map((item, index) => (
                  <td key={`${row.label}-${index}`} className="p-1">
                    {item ? (
                      <button
                        type="button"
                        onClick={() => void speakAsync(item.kana)}
                        aria-label={`${item.kana} ${item.romaji} ${item.ko}`}
                        className="min-h-14 w-full rounded-xl px-1 py-1.5 hover:bg-brand-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand"
                      >
                        <span lang="ja" className="block font-hanzi text-xl font-semibold">{item.kana}</span>
                        <span className="block text-[10px] uppercase tracking-wide text-slate-500">{item.romaji}</span>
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
      <p className="text-xs text-slate-500">글자를 누르면 기기 일본어 음성으로 읽어 줍니다.</p>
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
  const rows = useMemo(() => tab === 'katakana' ? KATAKANA : HIRAGANA, [tab]);

  return (
    <main className="space-y-4 p-4 pb-28">
      <div>
        <h1 className="text-xl font-bold">가나 발음표</h1>
        <p className="mt-1 text-sm text-slate-600">히라가나·가타카나를 소리와 함께 익히고, 예외 발음을 확인하세요.</p>
      </div>

      <div role="tablist" aria-label="가나 보기" className="grid grid-cols-4 gap-1.5">
        {TABS.map((item) => (
          <button
            key={item.value}
            type="button"
            role="tab"
            aria-selected={tab === item.value}
            onClick={() => setTab(item.value)}
            className={`rounded-lg px-2 py-2 text-sm font-semibold ${tab === item.value ? 'bg-brand text-white' : 'border border-slate-200 bg-white text-slate-600'}`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === 'hiragana' && <KanaTable rows={rows} title="히라가나 기본표" />}
      {tab === 'katakana' && <KanaTable rows={rows} title="가타카나 기본표" />}
      {tab === 'practice' && <Practice />}
      {tab === 'exceptions' && (
        <section className="space-y-3" aria-label="가나 예외 규칙">
          <h2 className="text-sm font-bold text-brand">예외와 주의할 발음</h2>
          {EXCEPTIONS.map((item) => (
            <article key={item.title} className="rounded-2xl border border-slate-200 bg-white p-4 space-y-2">
              <h3 className="font-semibold">{item.title}</h3>
              <p className="text-sm text-slate-600">{item.body}</p>
              <ul className="space-y-1 text-sm">
                {item.examples.map((example) => (
                  <li key={example.ja} className="flex items-center justify-between gap-3">
                    <span lang="ja">{example.ja}</span>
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
          <KanaTable rows={(tab === 'katakana' ? KATAKANA_DAKUTEN : DAKUTEN).map((row) => ({ label: row.label, cells: row.cells }))} title="탁음·반탁음" />
          <section className="space-y-2">
            <h2 className="text-sm font-bold text-brand">요음</h2>
            <div className="flex flex-wrap gap-2">
              {YOON.map((item) => (
                <button key={item.kana} type="button" onClick={() => void speakAsync(item.kana)} className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-center hover:bg-brand-50">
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
