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
  ['phrases', '핵심 문장'],
  ['vocab', '주요 단어'],
  ['topic', '묶음 단어'],
  ['notes', '회화 노트'],
] as const;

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
  useEffect(() => { void loadMeta().then(setMeta); }, []);
  const rec = recommendLesson(meta, prog, level);
  const unlocked = basic ? meta.length : meta.filter((m) => isUnlocked(prog, m.id)).length;
  const [params] = useSearchParams();
  const [pick, setPick] = useState<string | null>(params.get('id'));
  const sel = pick ?? rec?.id ?? null;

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

          <div className="grid grid-cols-2 gap-2" aria-label="레슨 콘텐츠 바로가기">
            {SECTIONS.map(([key, label]) => (
              <Link key={key} to={sel ? `/lesson/${sel}?tab=${key}` : '/path'} className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-center text-xs font-semibold text-slate-700">
                {label}
              </Link>
            ))}
          </div>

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
