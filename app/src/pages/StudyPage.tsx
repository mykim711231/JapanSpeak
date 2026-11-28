import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { loadMeta } from '../lib/contentLoader';
import { recommendLesson } from '../lib/recommend';
import { isUnlocked, useProgressStore } from '../stores/useProgressStore';
import { useSettingsStore } from '../stores/useSettingsStore';
import Icon from '../components/Icon';
import LessonSelect from '../components/LessonSelect';
import WordbookView from '../components/WordbookView';
import { Toggle } from '../components/ui';
import type { LessonMeta } from '../types/lesson';
import { useStudySource } from '../hooks/useStudySource';
import { studySourceLabel } from '../lib/studyContent';
import { isBasicMode } from '../lib/compatibility';
import { dueCards, useReviewStore } from '../stores/useReviewStore';

const card = 'rounded-2xl border border-slate-200 bg-white shadow-sm flex items-center gap-3 p-4';
const SECTIONS = [
  ['basic', '기본 대화', '첫 대화의 흐름과 인사·기본 표현'],
  ['applied', '응용 대화', '상황이 바뀐 응용 대화'],
  ['phrases', '핵심 문장', '필수·확장 표현을 문장 단위로'],
  ['vocab', '주요 단어', '본문의 핵심 단어와 예문'],
  ['topic', '주제별 단어', '본문과 함께 묶어 외울 주제 단어'],
  ['notes', '회화 노트', '실제 회화의 주의점과 뉘앙스'],
] as const;
type Section = typeof SECTIONS[number][0];

/** 학습 메뉴: 레슨 콘텐츠 탭 · 10분 데일리 · 편하게 듣기 · 심화 학습 · 복습 */
export default function StudyPage() {
  const basic = isBasicMode();
  const { source } = useStudySource();
  const [meta, setMeta] = useState<LessonMeta[]>([]);
  const prog = useProgressStore();
  const reviewCards = useReviewStore((s) => s.cards);
  const dueCount = dueCards(reviewCards).length;
  const level = useSettingsStore((s) => s.level);
  const { koVoice, setKoVoice } = useSettingsStore();
  const [tab, setTab] = useState<'study' | 'words'>('study');
  const [section, setSection] = useState<Section>('basic');
  useEffect(() => { void loadMeta().then(setMeta); }, []);
  const rec = recommendLesson(meta, prog, level);
  const unlocked = basic ? meta.length : meta.filter((m) => isUnlocked(prog, m.id)).length;
  const [params] = useSearchParams();
  const [pick, setPick] = useState<string | null>(params.get('id'));
  const sel = pick ?? rec?.id ?? null;
  const sectionInfo = SECTIONS.find(([key]) => key === section) ?? SECTIONS[0];

  return (
    <main className="space-y-3 p-4 pb-28">
      <div>
        <h1 className="text-xl font-bold">{tab === 'words' ? '단어' : '학습'}</h1>
        <p className="mt-1 text-sm text-slate-600">
          {tab === 'words' ? '과별 주제에 맞는 확장 단어를 의미 묶음으로 익혀요.' : '과를 고르고 레슨 콘텐츠 탭을 선택해 학습하세요.'}
        </p>
      </div>

      <div role="tablist" aria-label="학습 보기" className="grid grid-cols-2 gap-1.5">
        <button type="button" role="tab" aria-selected={tab === 'study'} onClick={() => setTab('study')} className={`rounded-lg px-3 py-2 text-sm font-semibold ${tab === 'study' ? 'bg-brand text-white' : 'border border-slate-200 bg-white text-slate-600'}`}>학습</button>
        <button type="button" role="tab" aria-selected={tab === 'words'} onClick={() => setTab('words')} className={`rounded-lg px-3 py-2 text-sm font-semibold ${tab === 'words' ? 'bg-brand text-white' : 'border border-slate-200 bg-white text-slate-600'}`}>단어</button>
      </div>

      {tab === 'words' ? <WordbookView /> : (
        <>
          <LessonSelect label="학습할 과" metas={meta} value={sel} onChange={setPick} recId={rec?.id} isDone={basic ? undefined : (id) => isUnlocked(prog, id)} />

          <div role="tablist" aria-label="레슨 콘텐츠 선택" className="flex gap-1 overflow-x-auto border-b border-slate-200 pb-1">
            {SECTIONS.map(([key, label]) => (
              <button key={key} type="button" role="tab" aria-selected={section === key} onClick={() => setSection(key)}
                className={`whitespace-nowrap rounded-t-lg px-2.5 py-1.5 text-xs font-semibold ${section === key ? 'bg-brand text-white' : 'text-slate-500'}`}>
                {label}
              </button>
            ))}
          </div>

          <Link to={sel ? `/lesson/${sel}?tab=${section}` : '/path'} className={card}>
            <Icon name="book" size={26} className="flex-none text-brand" />
            <span className="min-w-0 flex-1">
              <b className="block">{sectionInfo[1]} 학습</b>
              <span className="block text-xs text-slate-500">{sectionInfo[2]} · 교재 탭에서 전체 듣기와 학습 듣기를 시작해요.</span>
            </span>
            <Icon name="arrowRight" size={18} className="text-slate-400" />
          </Link>

          <Link to="/kana" className={card}>
            <Icon name="book" size={26} className="flex-none text-brand" />
            <span className="min-w-0 flex-1">
              <b className="block">가나 발음표</b>
              <span className="block text-xs text-slate-500">히라가나·가타카나·발음 연습·예외</span>
            </span>
            <Icon name="arrowRight" size={18} className="text-slate-400" />
          </Link>

          {!basic && (
            <>
              <Link to={`/daily?source=${source}${sel ? `&id=${sel}` : ''}`} className={card}>
                <Icon name="timer" size={26} className="flex-none text-brand" />
                <span className="min-w-0 flex-1">
                  <b className="block">10분 데일리</b>
                  <span className="block text-xs text-slate-500">{studySourceLabel(source)} · 6단계 타이머로 듣고 따라 해요.</span>
                </span>
                <Icon name="arrowRight" size={18} className="text-slate-400" />
              </Link>

              <Link to={sel ? `/lesson/${sel}/mastery` : '/path'} className={card}>
                <Icon name="target" size={26} className="flex-none text-brand" />
                <span className="min-w-0 flex-1">
                  <b className="block">심화 학습</b>
                  <span className="block text-xs text-slate-500">{studySourceLabel(source)} · 듣고 이해 → 보고 떠올리기(한글/일본어) → 따라 말하기로 깊이 익혀요.</span>
                </span>
                <Icon name="arrowRight" size={18} className="text-slate-400" />
              </Link>
            </>
          )}

          <Link to={sel ? `/lesson/${sel}/practice` : '/path'} className={card}>
            <Icon name="repeat" size={26} className="flex-none text-brand" />
            <span className="min-w-0 flex-1">
              <b className="block">복습 · 듣고 답하기</b>
              <span className="block text-xs text-slate-500">과별 복습 문제와 듣고 답하기를 학습 화면에서 확인해요.</span>
            </span>
            <Icon name="arrowRight" size={18} className="text-slate-400" />
          </Link>

          <Link to="/review" className={card}>
            <Icon name="repeat" size={26} className="flex-none text-brand" />
            <span className="min-w-0 flex-1">
              <b className="block">심화 학습 복습{dueCount ? ` (${dueCount}장)` : ''}</b>
              <span className="block text-xs text-slate-500">{dueCount ? '심화 학습에서 못한 문장을 다시 확인해요.' : '못한 문장이 생기면 여기서 언제든 복습해요.'}</span>
            </span>
            <Icon name="arrowRight" size={18} className="text-slate-400" />
          </Link>

          <Link to={`/passive?source=${source}`} className={card}>
            <Icon name="headphones" size={26} className="flex-none text-brand" />
            <span className="min-w-0 flex-1">
              <b className="block">편하게 듣기</b>
              <span className="block text-xs text-slate-500">{studySourceLabel(source)} · {basic ? `전체 ${unlocked}과를 바로 들어요.` : `심화 학습·데일리를 마친 과를 반복해 들어요. (해금 ${unlocked}과)`}</span>
            </span>
            <Icon name="arrowRight" size={18} className="text-slate-400" />
          </Link>

          <div className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4">
            <span className="min-w-0">
              <b className="block">한글 음성</b>
              <span className="block text-xs text-slate-500">{basic ? '편하게 듣기에서' : '세 학습에서'} 일본어 뒤에 한글 번역을 읽어 줘요.</span>
            </span>
            <Toggle label="한글 음성" on={koVoice} onClick={() => setKoVoice(!koVoice)} />
          </div>
        </>
      )}
    </main>
  );
}
