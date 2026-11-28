/** 일본어 본문. 후리가나 정렬은 후속 형태소 단계에서 붙이고, 현재는 원문을 그대로 보여 준다. */
export default function HanText({ zh, className }: {
  zh: string; pinyin?: string; ruby?: boolean; phrases?: number[]; showMeaningUnits?: boolean; className?: string; interactive?: boolean;
}) {
  return <span lang="ja" className={`han-text ${className ?? ''}`}>{zh}</span>;
}
