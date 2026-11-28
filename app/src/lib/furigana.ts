export type JapaneseToken = { s: string; r: string; b: string; p: string };
const B = import.meta.env.BASE_URL;
let pending: Promise<Record<string, JapaneseToken[]>> | null = null;

export const loadFurigana = (): Promise<Record<string, JapaneseToken[]>> =>
  (pending ??= fetch(`${B}data/furigana.json`)
    .then((response) => (response.ok ? response.json() as Promise<Record<string, JapaneseToken[]>> : {}))
    .catch(() => ({})));

export const RUBY_SOURCE = /[\u3400-\u9fff\u30a0-\u30ff]/;
export const hasRubySource = (value: string) => RUBY_SOURCE.test(value);
