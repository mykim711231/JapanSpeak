import { useEffect, useState, type KeyboardEvent } from 'react';
import { loadFurigana, type JapaneseToken } from '../lib/furigana';
import { useJapaneseTokenSheet } from '../stores/useJapaneseTokenSheet';

const KANJI = /[\u3400-\u9fff]/;
const hasKanji = (value: string) => KANJI.test(value);

/** 일본어 본문. 빌드 시 만든 형태소·읽기 데이터로 요미가나와 단어 조회를 붙인다. */
export default function HanText({ zh, ruby, interactive = true, className }: {
  zh: string; pinyin?: string; ruby?: boolean; phrases?: number[]; showMeaningUnits?: boolean; className?: string; interactive?: boolean;
}) {
  const [tokens, setTokens] = useState<JapaneseToken[] | null>(null);
  const open = useJapaneseTokenSheet((state) => state.open);

  useEffect(() => {
    if (!ruby) { setTokens(null); return; }
    let alive = true;
    void loadFurigana().then((map) => { if (alive) setTokens(map[zh] ?? null); });
    return () => { alive = false; };
  }, [zh, ruby]);

  if (!ruby || !tokens?.length) return <span lang="ja" className={`han-text ${className ?? ''}`}>{zh}</span>;

  const openToken = (token: JapaneseToken) => {
    if (!interactive) return;
    open({ surface: token.s, reading: token.r, base: token.b, pos: token.p });
  };
  const keyDown = (event: KeyboardEvent, token: JapaneseToken) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      openToken(token);
    }
  };

  return (
    <span lang="ja" className={`han-text ${className ?? ''}`}>
      {tokens.map((token, index) => {
        if (!hasKanji(token.s)) return <span key={index}>{token.s}</span>;
        return (
          <ruby
            key={index}
            role={interactive ? 'button' : undefined}
            tabIndex={interactive ? 0 : undefined}
            aria-label={interactive ? `${token.s}${token.r ? ` ${token.r}` : ''} 단어 보기` : undefined}
            onClick={() => openToken(token)}
            onKeyDown={(event) => keyDown(event, token)}
            className={interactive ? 'token-word' : undefined}
          >
            {token.s}
            {token.r && <rt>{token.r}</rt>}
          </ruby>
        );
      })}
    </span>
  );
}
