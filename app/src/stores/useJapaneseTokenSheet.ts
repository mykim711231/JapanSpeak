import { create } from 'zustand';

export type JapaneseTokenTarget = {
  surface: string;
  reading: string;
  base: string;
  pos: string;
  sentence?: string;
  start?: number;
  end?: number;
};

export const useJapaneseTokenSheet = create<{
  target: JapaneseTokenTarget | null;
  open: (target: JapaneseTokenTarget) => void;
  close: () => void;
}>((set) => ({
  target: null,
  open: (target) => set({ target }),
  close: () => set({ target: null }),
}));
