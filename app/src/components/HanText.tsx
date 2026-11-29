import { useEffect, useState, type KeyboardEvent } from 'react';
import { hasRubySource, loadFurigana, type JapaneseToken } from '../lib/furigana';
import { useJapaneseTokenSheet } from '../stores/useJapaneseTokenSheet';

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

  let offset = 0;
  const spans = tokens.map((token) => {
    const start = offset;
    offset += [...token.s].length;
    return { start, end: offset };
  });
  const openToken = (token: JapaneseToken, start: number, end: number) => {
    if (!interactive) return;
    open({ surface: token.s, reading: token.r, base: token.b, pos: token.p, sentence: zh, start, end });
  };
  const keyDown = (event: KeyboardEvent, token: JapaneseToken, start: number, end: number) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      openToken(token, start, end);
    }
  };

  return (
    <span lang="ja" className={`han-text ${className ?? ''}`}>
      {tokens.map((token, index) => {
        const isSymbol = !token.s.trim() || token.p === '記号';
        if (isSymbol) return <span key={index}>{token.s}</span>;
        const needsRuby = hasRubySource(token.s) && token.r && token.r !== token.s;
        const clickable = interactive;
        const { start, end } = spans[index];
        const tokenProps = {
          role: clickable ? 'button' as const : undefined,
          tabIndex: clickable ? 0 : undefined,
          'aria-label': clickable ? `${token.s}${token.r ? ` ${token.r}` : ''} 단어 보기` : undefined,
          onClick: () => openToken(token, start, end),
          onKeyDown: (event: KeyboardEvent) => keyDown(event, token, start, end),
        };
        if (needsRuby) {
          return (
            <ruby key={index} {...tokenProps} className={clickable ? 'han-ruby token-word' : 'han-ruby'}>
              {token.s}
              <rt>{token.r}</rt>
            </ruby>
          );
        }
        return <span key={index} {...tokenProps} className={clickable ? 'token-word' : undefined}>{token.s}</span>;
      })}
    </span>
  );
}
