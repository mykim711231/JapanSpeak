import { Link } from 'react-router-dom';
import { speakAsync } from '../lib/tts';
import {
  wordEtymology,
  wordExamples,
  wordLessonSources,
  wordMeanings,
  wordRelated,
  type WordbookWord,
} from '../lib/wordbook';
import Icon from './Icon';

export default function WordEntryDetails({ word, compact = false, onNavigate }: {
  word: WordbookWord;
  compact?: boolean;
  onNavigate?: () => void;
}) {
  const [primary, ...others] = wordMeanings(word);
  const etymology = wordEtymology(word);
  const examples = wordExamples(word);
  const sources = wordLessonSources(word);
  const related = wordRelated(word);
  const [mainSource, ...extraSources] = sources;
  const meaningClass = compact ? 'text-sm font-medium text-slate-800' : 'text-base font-semibold text-slate-900';
  const metaClass = compact ? 'text-xs' : 'text-sm';

  return (
    <div className="space-y-1.5">
      {primary && <p className={meaningClass}>{primary}</p>}
      {etymology && <p className={`${metaClass} text-slate-600`}>어원 · {etymology}</p>}
      {others.length > 0 && (
        <details>
          <summary className="cursor-pointer select-none text-xs text-slate-500">+ 다른 뜻 {others.length}개</summary>
          <ol className="mt-1 list-inside list-decimal space-y-0.5 text-sm text-slate-700">
            {others.map((meaning, index) => <li key={index}>{meaning}</li>)}
          </ol>
        </details>
      )}
      {examples.map((example, index) => (
        <div key={`${example.text}-${index}`} className="rounded-lg bg-slate-50 p-2">
          <div className="flex items-start gap-2">
            <button
              type="button"
              aria-label="예문 듣기"
              onClick={() => void speakAsync(example.text)}
              className="mt-0.5 grid h-6 w-6 flex-none place-items-center rounded-full bg-white text-brand"
            >
              <Icon name="speaker" size={12} />
            </button>
            <p lang="ja" className={`font-hanzi text-slate-800 ${compact ? 'text-sm' : 'text-base'}`}>{example.text}</p>
          </div>
          {example.reading && <p lang="ja" className="mt-1 text-xs text-slate-500">{example.reading}</p>}
          {example.ko && <p className="mt-0.5 text-xs text-slate-600">{example.ko}</p>}
        </div>
      ))}
      {mainSource && (
        <div className="space-y-0.5">
          <p className="text-xs font-semibold text-slate-500">출처</p>
          <Link to={`/lesson/${mainSource}`} onClick={onNavigate} className="inline-block text-xs text-brand underline">
            {mainSource} 과에서 보기
          </Link>
          {extraSources.length > 0 && (
            <details>
              <summary className="cursor-pointer select-none text-xs text-slate-500">+ 다른 출처 {extraSources.length}개</summary>
              <ul className="mt-1 space-y-0.5">
                {extraSources.map((id) => (
                  <li key={id}>
                    <Link to={`/lesson/${id}`} onClick={onNavigate} className="text-xs text-brand underline">{id} 과에서 보기</Link>
                  </li>
                ))}
              </ul>
            </details>
          )}
        </div>
      )}
      {related.length > 0 && (
        <div className="space-y-0.5">
          <p className="text-xs font-semibold text-slate-500">관련 어휘</p>
          <ul className="space-y-0.5 text-sm text-slate-700">
            {related.map((item, index) => (
              <li key={`${item.entryId ?? item.term ?? index}-${index}`}>
                {item.term ?? item.entryId}
                {item.reading && <span lang="ja" className="ml-1 text-xs text-slate-500">{item.reading}</span>}
                {(item.note ?? item.ko) && <span className="ml-1 text-xs text-slate-600">· {item.note ?? item.ko}</span>}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
