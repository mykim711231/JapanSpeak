export type MinimalPair = { a: string; aKo: string; b: string; bKo: string };
export type MoraWord = { word: string; count: number; ko: string };

export const MINIMAL_PAIRS: MinimalPair[] = [
  { a: 'おばさん', aKo: '아주머니', b: 'おばあさん', bKo: '할머니' },
  { a: 'おじさん', aKo: '아저씨', b: 'おじいさん', bKo: '할아버지' },
  { a: 'きて', aKo: '와서', b: 'きって', bKo: '우표' },
  { a: 'おと', aKo: '소리', b: 'おっと', bKo: '남편' },
  { a: 'ここ', aKo: '여기', b: 'こうこう', bKo: '고등학교' },
];

export const MORA_WORDS: MoraWord[] = [
  { word: 'おかあさん', count: 5, ko: '어머니' },
  { word: 'きって', count: 3, ko: '우표' },
  { word: 'がっこう', count: 4, ko: '학교' },
  { word: 'しんぶん', count: 4, ko: '신문' },
  { word: 'コーヒー', count: 4, ko: '커피' },
];
