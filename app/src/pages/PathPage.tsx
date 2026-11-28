import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { loadMeta } from '../lib/contentLoader';
import { useProgressStore } from '../stores/useProgressStore';
import type { LessonMeta } from '../types/lesson';
import Icon from '../components/Icon';
import WordbookView from '../components/WordbookView';

const VOLUMES = [
  { vol: 1, level: 'N5', title: '첫 만남과 기본' },
  { vol: 2, level: 'N5~N4', title: '일상 소비와 외식' },
  { vol: 3, level: 'N4', title: '이동과 여행 준비' },
  { vol: 4, level: 'N4~N3', title: '숙박과 생활 서비스' },
  { vol: 5, level: 'N3', title: '관계와 문제 해결' },
  { vol: 6, level: 'N3~N2', title: '직장 기본과 회의' },
  { vol: 7, level: 'N2', title: '고객·협상·프로젝트' },
  { vol: 8, level: 'N2', title: '자연스러운 구어와 토론' },
] as const;

export default function PathPage() {
  const [meta, setMeta] = useState<LessonMeta[]>([]);
  const [sp] = useSearchParams();
  const [tab, setTab] = useState<'path' | 'words'>('path');
  const done = useProgressStore((s) => s.done);
  const markDone = useProgressStore((s) => s.markDone);
  const markUndone = useProgressStore((s) => s.markUndone);
  const lv = Number(sp.get('lv'));
  const targetVol = lv >= 1 && lv <= 4 ? lv * 2 - 1 : 0;

  useEffect(() => { void loadMeta().then(setMeta); }, []);
  useEffect(() => {
    if (!meta.length || !targetVol) return;
    document.getElementById(`vol-${targetVol}`)?.scrollIntoView({ block: 'start' });
  }, [meta, targetVol]);

  const totalDone = useMemo(() => meta.filter((m) => done[m.id]).length, [meta, done]);
  const grouped = useMemo(() => {
    const map = new Map<number, LessonMeta[]>();
    for (const lesson of meta) {
      const rows = map.get(lesson.vol) ?? [];
      rows.push(lesson);
      map.set(lesson.vol, rows);
    }
    return map;
  }, [meta]);

  return (
    <main className="space-y-4 p-4 pb-28">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-bold">{tab === 'path' ? '학습 경로' : '단어'}</h1>
          <p className="text-xs text-slate-500">{tab === 'path' ? 'Doc/Markdown 순서 · 8권 160과' : '기본 단어 · 주제별 단어 묶음 암기'}</p>
        </div>
        <Link to="/" className="text-sm text-slate-500">홈</Link>
      </div>

      <div role="tablist" aria-label="학습 경로 보기" className="grid grid-cols-2 gap-1.5">
        <button type="button" role="tab" aria-selected={tab === 'path'} onClick={() => setTab('path')} className={`rounded-lg px-3 py-2 text-sm font-semibold ${tab === 'path' ? 'bg-brand text-white' : 'border border-slate-200 bg-white text-slate-600'}`}>학습 경로</button>
        <button type="button" role="tab" aria-selected={tab === 'words'} onClick={() => setTab('words')} className={`rounded-lg px-3 py-2 text-sm font-semibold ${tab === 'words' ? 'bg-brand text-white' : 'border border-slate-200 bg-white text-slate-600'}`}>단어</button>
      </div>

      {tab === 'path' && <>
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold">전체 진행</p>
            <p className="text-xs text-slate-500">{totalDone}/{meta.length || 160}과 완료</p>
          </div>
          <span className="text-brand"><Icon name="map" size={24} /></span>
        </div>
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100" role="progressbar" aria-valuemin={0} aria-valuemax={meta.length || 160} aria-valuenow={totalDone}>
          <div className="h-full rounded-full bg-brand transition-all" style={{ width: `${meta.length ? (totalDone / meta.length) * 100 : 0}%` }} />
        </div>
      </section>

      <nav aria-label="권 바로가기" className="grid grid-cols-4 gap-1.5">
        {VOLUMES.map((info) => (
          <button
            key={info.vol}
            type="button"
            onClick={() => document.getElementById(`vol-${info.vol}`)?.scrollIntoView({ block: 'start' })}
            className="rounded-lg border border-slate-200 bg-white px-1 py-2 text-center text-slate-700"
          >
            <span className="block text-sm font-bold">{info.vol}권</span>
            <span className="block text-[10px] text-slate-500">{info.level}</span>
          </button>
        ))}
      </nav>

      {VOLUMES.map((info) => {
        const rows = grouped.get(info.vol) ?? [];
        const count = rows.filter((m) => done[m.id]).length;
        return (
          <section key={info.vol} id={`vol-${info.vol}`} className="scroll-mt-3 space-y-2">
            <div className="flex items-end justify-between gap-2">
              <div>
                <p className="text-[11px] font-semibold text-brand">Vol.{info.vol} · {info.level}</p>
                <h2 className="text-base font-bold">{info.title}</h2>
              </div>
              <span className="text-xs text-slate-500">{count}/{rows.length}과</span>
            </div>
            <ul className="overflow-hidden rounded-2xl border border-slate-200 bg-white divide-y divide-slate-100">
              {rows.map((m) => {
                const isDone = !!done[m.id];
                return (
                  <li key={m.id} className="flex items-center">
                    <Link to={`/lesson/${m.id}`} className="flex min-w-0 flex-1 items-center gap-3 px-3 py-3">
                      <span className={`grid h-8 w-8 flex-none place-items-center rounded-full text-xs font-bold ${isDone ? 'bg-brand text-white' : 'bg-brand-50 text-brand'}`}>
                        {String(m.no).padStart(2, '0')}
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-semibold">{m.titleKo}</span>
                        <span className="block truncate text-xs text-slate-500">{m.titleZh} · {m.titlePinyin}</span>
                      </span>
                    </Link>
                    <button
                      type="button"
                      aria-pressed={isDone}
                      aria-label={`${m.no}. ${m.titleKo}: ${isDone ? '미완료로 변경' : '완료로 표시'}`}
                      onClick={() => isDone ? markUndone(m.id) : markDone(m.id)}
                      className={`mr-3 grid h-7 w-7 flex-none place-items-center rounded-full border transition ${isDone ? 'border-brand bg-brand text-white' : 'border-slate-300 bg-white text-transparent hover:border-brand'}`}
                    >
                      <Icon name="check" size={14} />
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
      </>}

      {tab === 'words' && <WordbookView />}
    </main>
  );
}
