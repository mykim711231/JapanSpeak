import { create } from 'zustand';
import { persist } from 'zustand/middleware';

type Entry = { box: number; due: number };
const DAY = 86_400_000;
const BOX_DAYS = [0, 1, 3, 7, 14, 30];

type S = {
  cards: Record<string, Entry>;
  ensure: (keys: string[]) => void;
  grade: (key: string, known: boolean) => void;
};

export const useFlashcardStore = create<S>()(persist((set) => ({
  cards: {},
  ensure: (keys) => set((state) => {
    let changed = false;
    const cards = { ...state.cards };
    for (const key of keys) {
      if (!cards[key]) {
        cards[key] = { box: 1, due: Date.now() };
        changed = true;
      }
    }
    return changed ? { cards } : state;
  }),
  grade: (key, known) => set((state) => {
    const current = state.cards[key] ?? { box: 1, due: Date.now() };
    const box = known ? Math.min(BOX_DAYS.length - 1, current.box + 1) : 1;
    return { cards: { ...state.cards, [key]: { box, due: Date.now() + BOX_DAYS[box] * DAY } } };
  }),
}), { name: 'japanspeak-flashcards', version: 1 }));

export const flashcardIsDue = (entry: Entry | undefined) => !entry || entry.due <= Date.now();
