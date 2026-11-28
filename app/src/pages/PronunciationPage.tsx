import { Link } from 'react-router-dom';
import Icon from '../components/Icon';
import { EXCEPTIONS } from '../lib/kana';
import { speakAsync } from '../lib/tts';

export default function PronunciationPage() {
  return (
    <main className="space-y-4 p-4 pb-28">
      <Link to="/kana" className="text-sm text-slate-500">← 가나 발음표</Link>
      <header>
        <h1 className="text-xl font-bold">발음 규칙과 예외</h1>
        <p className="mt-1 text-sm text-slate-600">일본어를 읽을 때 자주 만나는 발음 변화를 예문과 함께 확인하세요.</p>
      </header>

      <section className="space-y-3" aria-label="일본어 발음 규칙">
        {EXCEPTIONS.map((item) => (
          <article key={item.title} className="space-y-2 rounded-2xl border border-slate-200 bg-white p-4">
            <h2 className="font-semibold">{item.title}</h2>
            <p className="text-sm text-slate-600">{item.body}</p>
            <ul className="space-y-1 text-sm">
              {item.examples.map((example) => (
                <li key={example.ja} className="flex items-center justify-between gap-3">
                  <button type="button" onClick={() => void speakAsync(example.ja)} className="inline-flex items-center gap-1 text-left" aria-label={`${example.ja} 듣기`}>
                    <Icon name="speaker" size={13} className="text-brand" />
                    <span lang="ja">{example.ja}</span>
                  </button>
                  <span className="text-right text-xs text-slate-500">{example.ko}</span>
                </li>
              ))}
            </ul>
          </article>
        ))}
      </section>

      <Link to="/kana" className="block rounded-xl border border-slate-200 bg-white px-4 py-3 text-center text-sm font-semibold text-brand">가나 표로 돌아가기</Link>
    </main>
  );
}
