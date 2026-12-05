import { Link, useSearchParams } from 'react-router-dom';
import { useLessonMeta } from '../hooks/useLessonMeta';
import { useProgressStore } from '../stores/useProgressStore';
import { dueCards, useReviewStore } from '../stores/useReviewStore';
import { useSettingsStore } from '../stores/useSettingsStore';
import { Toggle } from '../components/ui';
import Icon from '../components/Icon';

const card = 'rounded-2xl border border-slate-200 bg-white shadow-sm flex items-center gap-3 p-4';

/** 학습 메뉴: 10분 데일리 · 심화 학습 · 복습 · 편하게 듣기 · 플래시카드 */
export default function StudyPage() {
  const simple = useSettingsStore((st) => st.simpleMode);
  const setSimpleMode = useSettingsStore((st) => st.setSimpleMode);
  const [params] = useSearchParams();
  const { meta, retry } = useLessonMeta();
  const pick = params.get('id');
  const prog = useProgressStore();
  const reviewCards = useReviewStore((s) => s.cards);
  const dueCount = dueCards(reviewCards).length;
  const { koVoice, setKoVoice } = useSettingsStore();
  const rec = meta?.find((m) => !prog.done[m.id]) ?? meta?.[0];
  // 과 선택 칸은 두지 않는다. 주소의 과 → 최근 공부한 과(안 끝낸 경우) → 추천 과 순서로 정한다.
  const recent = meta?.find((m) => m.id === prog.last && !prog.done[m.id]);
  const sel = meta?.some((item) => item.id === pick) ? pick : (recent ?? rec)?.id;
  const selLesson = meta?.find((m) => m.id === sel);
  const done = Object.keys(prog.done).length;

  if (!meta?.length) return (
    <main className="p-4 pb-28 space-y-3">
      <h1 className="text-xl font-bold">학습</h1>
      {meta === null ? <p role="status" className="text-sm text-slate-600">학습할 과를 불러오는 중…</p> : <div className="card space-y-2">
          <p role="status" className="text-sm text-slate-600">교재 목록을 불러오지 못했어요.</p>
          <button type="button" onClick={retry} className="min-h-11 rounded-full border border-brand px-3 text-sm font-semibold text-brand">교재 다시 불러오기</button>
        </div>}
      {dueCount > 0 && <Link to="/review" className={card}>심화 학습 복습 ({dueCount})</Link>}
    </main>
  );

  const masteryCard = (
      <Link to={sel ? `/lesson/${sel}/mastery` : '/path'} className={card}>
        <Icon name="target" size={26} className="text-brand flex-none" />
        <span className="min-w-0 flex-1"><b className="block">심화 학습</b><span className="block text-xs text-slate-500">듣고 이해 → 떠올리기 → 따라 말하기</span></span>
        <Icon name="chevronRight" size={18} className="text-slate-400" />
      </Link>
  );
  const reviewCard = (
      <Link to="/review" className={card}>
        <Icon name="repeat" size={26} className="text-brand flex-none" />
        <span className="min-w-0 flex-1"><b className="block">심화 학습 복습{dueCount ? ` (${dueCount}장)` : ''}</b><span className="block text-xs text-slate-500">심화 학습 오답과 이해도를 표시한 문장</span></span>
        <Icon name="chevronRight" size={18} className="text-slate-400" />
      </Link>
  );
  const flashCard = (
      <Link to={sel ? `/flashcards?id=${sel}` : '/flashcards'} className={card}>
        <Icon name="book" size={26} className="text-brand flex-none" />
        <span className="min-w-0 flex-1"><b className="block">플래시카드</b><span className="block text-xs text-slate-500">기본·응용 대화와 주요·묶음 단어를 복습해요.</span></span>
        <Icon name="chevronRight" size={18} className="text-slate-400" />
      </Link>
  );
  const koVoiceCard = (
      <div className={card}>
        <span className="min-w-0 flex-1">
          <b className="block">한글 음성</b>
          <span className="block text-xs text-slate-500">데일리·편하게 듣기·심화 학습에서 일본어 뒤에 한글 번역을 읽어 줘요.</span>
        </span>
        <Toggle label="한글 음성" on={koVoice} onClick={() => setKoVoice(!koVoice)} />
      </div>
  );

  return (
    <main className="p-4 pb-28 space-y-3">
      <h1 className="text-xl font-bold">학습</h1>
      <label className="flex min-h-12 items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-2">
        <span className="min-w-0"><b className="block">간단 모드</b><span className="block text-xs text-slate-500">꼭 필요한 기능만 크게 보여 줘요.</span></span>
        <input type="checkbox" role="switch" checked={simple} onChange={(e) => setSimpleMode(e.target.checked)} className="h-6 w-6 accent-brand" aria-label="간단 모드" />
      </label>
      {selLesson && <p className="text-sm text-slate-600"><b className="text-slate-800">{selLesson.vol}권 {selLesson.no}과 · {selLesson.titleZh} · {selLesson.titleKo}</b>로 학습해요. 다른 과는 <Link to="/path" className="text-brand underline">교재 목차</Link>에서 고르세요.</p>}

      <Link to={sel ? `/daily?id=${sel}` : '/daily'} className={card}>
        <Icon name="timer" size={26} className="text-brand flex-none" />
        <span className="min-w-0 flex-1"><b className="block">10분 데일리</b><span className="block text-xs text-slate-500">기본·응용 대화 · 6단계 타이머로 듣고 따라 해요</span></span>
        <Icon name="chevronRight" size={18} className="text-slate-400" />
      </Link>

      {!simple && masteryCard}

      {!simple && reviewCard}

      <Link to="/passive" className={card}>
        <Icon name="headphones" size={26} className="text-brand flex-none" />
        <span className="min-w-0 flex-1"><b className="block">편하게 듣기</b><span className="block text-xs text-slate-500">마지막으로 들은 과부터 이어 들어요</span></span>
        <Icon name="chevronRight" size={18} className="text-slate-400" />
      </Link>
      {simple && (
        <details className="rounded-2xl border border-slate-200 bg-white p-3">
          <summary className="min-h-11 cursor-pointer py-2 text-base font-semibold">더 보기 (심화 학습·복습·플래시카드·한글 음성)</summary>
          <div className="mt-2 space-y-3">
            {masteryCard}
            {reviewCard}
            {flashCard}
            {koVoiceCard}
          </div>
        </details>
      )}

      {!simple && flashCard}

      {!simple && koVoiceCard}

      <p className="text-center text-xs text-slate-400">완료 {done}/{meta.length}과</p>
    </main>
  );
}
