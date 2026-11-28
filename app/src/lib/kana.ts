export type KanaCell = { kana: string; romaji: string; ko: string };
export type KanaRow = { label: string; cells: (KanaCell | null)[] };

const cell = (kana: string, romaji: string, ko: string): KanaCell => ({ kana, romaji, ko });
const empty = null;

export const HIRAGANA: KanaRow[] = [
  { label: 'あ行', cells: [cell('あ', 'a', '아'), cell('い', 'i', '이'), cell('う', 'u', '우'), cell('え', 'e', '에'), cell('お', 'o', '오')] },
  { label: 'か行', cells: [cell('か', 'ka', '카'), cell('き', 'ki', '키'), cell('く', 'ku', '쿠'), cell('け', 'ke', '케'), cell('こ', 'ko', '코')] },
  { label: 'さ行', cells: [cell('さ', 'sa', '사'), cell('し', 'shi', '시'), cell('す', 'su', '스'), cell('せ', 'se', '세'), cell('そ', 'so', '소')] },
  { label: 'た行', cells: [cell('た', 'ta', '타'), cell('ち', 'chi', '치'), cell('つ', 'tsu', '쓰'), cell('て', 'te', '테'), cell('と', 'to', '토')] },
  { label: 'な行', cells: [cell('な', 'na', '나'), cell('に', 'ni', '니'), cell('ぬ', 'nu', '누'), cell('ね', 'ne', '네'), cell('の', 'no', '노')] },
  { label: 'は行', cells: [cell('は', 'ha', '하'), cell('ひ', 'hi', '히'), cell('ふ', 'fu', '후'), cell('へ', 'he', '헤'), cell('ほ', 'ho', '호')] },
  { label: 'ま行', cells: [cell('ま', 'ma', '마'), cell('み', 'mi', '미'), cell('む', 'mu', '무'), cell('め', 'me', '메'), cell('も', 'mo', '모')] },
  { label: 'や行', cells: [cell('や', 'ya', '야'), empty, cell('ゆ', 'yu', '유'), empty, cell('よ', 'yo', '요')] },
  { label: 'ら行', cells: [cell('ら', 'ra', '라'), cell('り', 'ri', '리'), cell('る', 'ru', '루'), cell('れ', 're', '레'), cell('ろ', 'ro', '로')] },
  { label: 'わ行', cells: [cell('わ', 'wa', '와'), empty, empty, empty, cell('を', 'o', '오')] },
  { label: 'ん', cells: [cell('ん', 'n', '응'), empty, empty, empty, empty] },
];

export const KATAKANA: KanaRow[] = [
  { label: 'ア行', cells: [cell('ア', 'a', '아'), cell('イ', 'i', '이'), cell('ウ', 'u', '우'), cell('エ', 'e', '에'), cell('オ', 'o', '오')] },
  { label: 'カ行', cells: [cell('カ', 'ka', '카'), cell('キ', 'ki', '키'), cell('ク', 'ku', '쿠'), cell('ケ', 'ke', '케'), cell('コ', 'ko', '코')] },
  { label: 'サ行', cells: [cell('サ', 'sa', '사'), cell('シ', 'shi', '시'), cell('ス', 'su', '스'), cell('セ', 'se', '세'), cell('ソ', 'so', '소')] },
  { label: 'タ行', cells: [cell('タ', 'ta', '타'), cell('チ', 'chi', '치'), cell('ツ', 'tsu', '쓰'), cell('テ', 'te', '테'), cell('ト', 'to', '토')] },
  { label: 'ナ行', cells: [cell('ナ', 'na', '나'), cell('ニ', 'ni', '니'), cell('ヌ', 'nu', '누'), cell('ネ', 'ne', '네'), cell('ノ', 'no', '노')] },
  { label: 'ハ行', cells: [cell('ハ', 'ha', '하'), cell('ヒ', 'hi', '히'), cell('フ', 'fu', '후'), cell('ヘ', 'he', '헤'), cell('ホ', 'ho', '호')] },
  { label: 'マ行', cells: [cell('マ', 'ma', '마'), cell('ミ', 'mi', '미'), cell('ム', 'mu', '무'), cell('メ', 'me', '메'), cell('モ', 'mo', '모')] },
  { label: 'ヤ行', cells: [cell('ヤ', 'ya', '야'), empty, cell('ユ', 'yu', '유'), empty, cell('ヨ', 'yo', '요')] },
  { label: 'ラ行', cells: [cell('ラ', 'ra', '라'), cell('リ', 'ri', '리'), cell('ル', 'ru', '루'), cell('レ', 're', '레'), cell('ロ', 'ro', '로')] },
  { label: 'ワ行', cells: [cell('ワ', 'wa', '와'), empty, empty, empty, cell('ヲ', 'o', '오')] },
  { label: 'ン', cells: [cell('ン', 'n', '응'), empty, empty, empty, empty] },
];

export const DAKUTEN: { label: string; cells: KanaCell[] }[] = [
  { label: 'が行', cells: [cell('が', 'ga', '가'), cell('ぎ', 'gi', '기'), cell('ぐ', 'gu', '구'), cell('げ', 'ge', '게'), cell('ご', 'go', '고')] },
  { label: 'ざ行', cells: [cell('ざ', 'za', '자'), cell('じ', 'ji', '지'), cell('ず', 'zu', '즈'), cell('ぜ', 'ze', '제'), cell('ぞ', 'zo', '조')] },
  { label: 'だ行', cells: [cell('だ', 'da', '다'), cell('ぢ', 'ji', '지'), cell('づ', 'zu', '즈'), cell('で', 'de', '데'), cell('ど', 'do', '도')] },
  { label: 'ば行', cells: [cell('ば', 'ba', '바'), cell('び', 'bi', '비'), cell('ぶ', 'bu', '부'), cell('べ', 'be', '베'), cell('ぼ', 'bo', '보')] },
  { label: 'ぱ行', cells: [cell('ぱ', 'pa', '파'), cell('ぴ', 'pi', '피'), cell('ぷ', 'pu', '푸'), cell('ぺ', 'pe', '페'), cell('ぽ', 'po', '포')] },
];


export const KATAKANA_DAKUTEN: { label: string; cells: KanaCell[] }[] = [
  { label: 'ガ行', cells: [cell('ガ', 'ga', '가'), cell('ギ', 'gi', '기'), cell('グ', 'gu', '구'), cell('ゲ', 'ge', '게'), cell('ゴ', 'go', '고')] },
  { label: 'ザ行', cells: [cell('ザ', 'za', '자'), cell('ジ', 'ji', '지'), cell('ズ', 'zu', '즈'), cell('ゼ', 'ze', '제'), cell('ゾ', 'zo', '조')] },
  { label: 'ダ行', cells: [cell('ダ', 'da', '다'), cell('ヂ', 'ji', '지'), cell('ヅ', 'zu', '즈'), cell('デ', 'de', '데'), cell('ド', 'do', '도')] },
  { label: 'バ行', cells: [cell('バ', 'ba', '바'), cell('ビ', 'bi', '비'), cell('ブ', 'bu', '부'), cell('ベ', 'be', '베'), cell('ボ', 'bo', '보')] },
  { label: 'パ行', cells: [cell('パ', 'pa', '파'), cell('ピ', 'pi', '피'), cell('プ', 'pu', '푸'), cell('ペ', 'pe', '페'), cell('ポ', 'po', '포')] },
];

export const YOON: KanaCell[] = [
  cell('きゃ', 'kya', '캬'), cell('きゅ', 'kyu', '큐'), cell('きょ', 'kyo', '쿄'),
  cell('しゃ', 'sha', '샤'), cell('しゅ', 'shu', '슈'), cell('しょ', 'sho', '쇼'),
  cell('ちゃ', 'cha', '차'), cell('ちゅ', 'chu', '추'), cell('ちょ', 'cho', '초'),
  cell('にゃ', 'nya', '냐'), cell('にゅ', 'nyu', '뉴'), cell('にょ', 'nyo', '뇨'),
  cell('ひゃ', 'hya', '햐'), cell('ひゅ', 'hyu', '휴'), cell('ひょ', 'hyo', '효'),
  cell('みゃ', 'mya', '먀'), cell('みゅ', 'myu', '뮤'), cell('みょ', 'myo', '묘'),
  cell('りゃ', 'rya', '랴'), cell('りゅ', 'ryu', '류'), cell('りょ', 'ryo', '료'),
  cell('ぎゃ', 'gya', '갸'), cell('ぎゅ', 'gyu', '규'), cell('ぎょ', 'gyo', '교'),
  cell('じゃ', 'ja', '자'), cell('じゅ', 'ju', '주'), cell('じょ', 'jo', '조'),
  cell('びゃ', 'bya', '뱌'), cell('びゅ', 'byu', '뷰'), cell('びょ', 'byo', '뵤'),
  cell('ぴゃ', 'pya', '퍄'), cell('ぴゅ', 'pyu', '퓨'), cell('ぴょ', 'pyo', '표'),
];

export const QUIZ_KANA: KanaCell[] = [
  ...HIRAGANA.flatMap((row) => row.cells.filter((c): c is KanaCell => !!c)),
  ...DAKUTEN.flatMap((row) => row.cells),
  ...YOON,
];

export const EXCEPTIONS: { title: string; body: string; examples: { ja: string; ko: string }[] }[] = [
  {
    title: '조사 は・へ・を',
    body: '조사로 쓰일 때 표기와 발음이 다릅니다.',
    examples: [
      { ja: '私は学生です。', ko: '와타시와' },
      { ja: '学校へ行きます。', ko: '갓코우에' },
      { ja: '水を飲みます。', ko: '미즈오' },
    ],
  },
  {
    title: '장음',
    body: '모음을 길게 끌어 발음합니다. 가타카나는 ー로 표시합니다.',
    examples: [
      { ja: 'おかあさん', ko: '오카아상' },
      { ja: 'コーヒー', ko: '코히' },
      { ja: '東京', ko: '도오쿄오' },
    ],
  },
  {
    title: '촉음 っ',
    body: '짧게 멈추었다가 다음 음을 세게 냅니다.',
    examples: [
      { ja: 'きって', ko: '킷테' },
      { ja: 'がっこう', ko: '갓코오' },
      { ja: 'ちょっと', ko: '춋토' },
    ],
  },
  {
    title: '요음 ゃ・ゅ・ょ',
    body: '작은 や·ゆ·よ를 붙여 한 모라처럼 발음합니다.',
    examples: [
      { ja: 'きゃく', ko: '캬쿠' },
      { ja: 'しゅみ', ko: '슈미' },
      { ja: 'りょこう', ko: '료코오' },
    ],
  },
  {
    title: '발음 ん',
    body: '뒤 음에 따라 소리가 달라지지만 표기는 ん 하나입니다.',
    examples: [
      { ja: 'せんせい', ko: '센세이' },
      { ja: 'しんぶん', ko: '심분' },
      { ja: 'まんが', ko: '망가' },
    ],
  },
  {
    title: '가타카나 ヴ・ヵ・ヶ',
    body: '외래어의 v, 작은 か·け를 표시할 때 씁니다.',
    examples: [
      { ja: 'ヴァイオリン', ko: '바이오린' },
      { ja: '一ヵ月', ko: '잇카게쓰' },
      { ja: '二ヶ所', ko: '니카쇼' },
    ],
  },
  {
    title: '연탁 連濁',
    body: '두 말이 결합할 때 뒤 말의 첫 음이 탁음으로 바뀌는 규칙입니다.',
    examples: [
      { ja: '花火', ko: '하나비 (꽃불)' },
      { ja: '手袋', ko: '테부쿠로 (장갑)' },
      { ja: '人々', ko: '히토비토 (사람들)' },
    ],
  },
  {
    title: '모음 무성화',
    body: 'い·う가 무성 자음 사이에서 거의 들리지 않게 되는 경우가 있습니다.',
    examples: [
      { ja: 'です', ko: '데스 → 데스(스 약화)' },
      { ja: 'すき', ko: '스키 → 스키(스 약화)' },
      { ja: 'した', ko: '시타 → 시타(시 약화)' },
    ],
  },
  {
    title: '숫자·조수사',
    body: '같은 숫자라도 조수사에 따라 발음이 달라집니다.',
    examples: [
      { ja: '一本', ko: '잇폰 (1개)' },
      { ja: '三本', ko: '산본 (3개)' },
      { ja: '十分', ko: '줏푼 (10분)' },
    ],
  },
  {
    title: '날짜 읽기',
    body: '1~10일, 14일, 20일, 24일은 불규칙 읽기를 사용합니다.',
    examples: [
      { ja: '一日', ko: '츠이타치 (1일)' },
      { ja: '十四日', ko: '주우욧카 (14일)' },
      { ja: '二十日', ko: '하츠카 (20일)' },
    ],
  },
  {
    title: '동사 음변',
    body: '동사 활용에서 어미 뒤 소리가 변합니다. 예: 書く→書いた, 待つ→待った, 飲む→飲んだ.',
    examples: [
      { ja: '書いた', ko: '카이타 (썼다)' },
      { ja: '待った', ko: '맛타 (기다렸다)' },
      { ja: '飲んだ', ko: '논다 (마셨다)' },
    ],
  },
  {
    title: '피치 액센트',
    body: '같은 가나도 액센트 위치에 따라 뜻이 달라질 수 있습니다. 지역 차이도 있습니다.',
    examples: [
      { ja: '箸', ko: '하시 (젓가락)' },
      { ja: '橋', ko: '하시 (다리)' },
      { ja: '端', ko: '하시 (끝)' },
    ],
  },
  {
    title: '외래어 표기',
    body: '외래어는 가타카나로 쓰며, 원어의 소리를 일본어 음절에 맞춰 표기합니다.',
    examples: [
      { ja: 'ティー', ko: '티 (tea)' },
      { ja: 'ファン', ko: '팬 (fan)' },
      { ja: 'ヴァイオリン', ko: '바이오린 (violin)' },
    ],
  },
  {
    title: '모라(拍)와 박자',
    body: '일본어는 모라 단위로 리듬을 셉니다. ん·っ·장음도 각각 한 모라입니다.',
    examples: [
      { ja: 'おかあさん', ko: '오카아상 (5모라)' },
      { ja: 'きって', ko: '킷테 (3모라)' },
      { ja: 'がっこう', ko: '갓코오 (4모라)' },
    ],
  },
  {
    title: '장음 규칙',
    body: 'お단 뒤 う, え단 뒤 い는 장음이 됩니다. おおきい·とおい 같은 예외와 가타카나 ー도 함께 익힙니다.',
    examples: [
      { ja: 'おとうさん', ko: '오토오상 (아버지)' },
      { ja: 'えいが', ko: '에이가 (영화)' },
      { ja: 'おおきい', ko: '오오키이 (크다)' },
    ],
  },
  {
    title: '촉음의 소리 변화',
    body: 'っ 뒤에 오는 행에 따라 막는 소리가 달라집니다. か·さ·た·ぱ행 앞에서 특히 또렷하게 끊습니다.',
    examples: [
      { ja: 'がっこう', ko: '갓코오 (학교)' },
      { ja: 'きって', ko: '킷테 (우표)' },
      { ja: 'いっぱい', ko: '잇파이 (가득)' },
    ],
  },
  {
    title: 'ん의 소리 변화',
    body: 'ん은 뒤 음에 따라 m·n·ng에 가까운 소리로 바뀝니다.',
    examples: [
      { ja: 'しんぶん', ko: '심분 (신문)' },
      { ja: 'せんせい', ko: '센세이 (선생님)' },
      { ja: 'まんが', ko: '망가 (만화)' },
    ],
  },
  {
    title: '탁음·반탁음',
    body: 'か·さ·た·は행에 탁점(゛)이나 반탁점(゜)이 붙어 소리가 변합니다.',
    examples: [
      { ja: 'かぎ', ko: '카기 (열쇠)' },
      { ja: 'えび', ko: '에비 (새우)' },
      { ja: 'てんぷら', ko: '텐푸라 (튀김)' },
    ],
  },
  {
    title: '조수사 읽기',
    body: '사람·장·잔·마리·살·층 등 조수사에 따라 숫자 읽기가 달라집니다.',
    examples: [
      { ja: '一人', ko: '히토리 (1명)' },
      { ja: '二人', ko: '후타리 (2명)' },
      { ja: '一枚', ko: '이치마이 (1장)' },
      { ja: '一杯', ko: '잇파이 (1잔)' },
      { ja: '一匹', ko: '잇피키 (1마리)' },
    ],
  },
  {
    title: '동사 음변 상세',
    body: 'て·た형은 う·つ·る→って/った, む·ぶ·ぬ→んで/んだ, く→いて/いた, ぐ→いで/いだ, す→して/した로 변합니다. 行く는 예외입니다.',
    examples: [
      { ja: '書いて', ko: '카이테 (쓰고)' },
      { ja: '待って', ko: '맛테 (기다리고)' },
      { ja: '飲んで', ko: '논데 (마시고)' },
      { ja: '話して', ko: '하나시테 (말하고)' },
    ],
  },
  {
    title: '구어 축약',
    body: '빠른 회화에서는 소리가 줄어듭니다. 교재 표기와 실제 발음의 차이를 함께 익힙니다.',
    examples: [
      { ja: '食べている → 食べてる', ko: '타베테이루 → 타베테루' },
      { ja: 'しておく → しとく', ko: '시테오쿠 → 시토쿠' },
      { ja: 'しまった → しちゃった', ko: '시맛타 → 시챳타' },
      { ja: '行かなければ → 行かなきゃ', ko: '이카나케레바 → 이카나캬' },
    ],
  },
  {
    title: '외래어 특수음',
    body: '외래어는 ティ·ファ·ヴ·ウィ·シェ·ジェ·チェ·ツァ·トゥ·ドゥ 같은 조합으로 원어 소리를 살립니다.',
    examples: [
      { ja: 'ティー', ko: '티 (tea)' },
      { ja: 'ファン', ko: '팬 (fan)' },
      { ja: 'ヴァイオリン', ko: '바이오린 (violin)' },
      { ja: 'ウィンドウ', ko: '윈도 (window)' },
    ],
  },
  {
    title: '문장 억양',
    body: '같은 문장도 끝을 올리면 질문, 내리면 단정, 확인·감탄은 억양이 달라집니다.',
    examples: [
      { ja: '行きますか。', ko: '이키마스카? (질문·상승)' },
      { ja: 'そうですか。', ko: '소오데스카 (확인·감탄)' },
      { ja: '大丈夫ですか。', ko: '다이죠오부데스카? (걱정·확인)' },
    ],
  },
  {
    title: '숫자 읽기 변형',
    body: '4·7·9는 뒤에 오는 말에 따라 よん/し, なな/しち, きゅう/く로 달라집니다.',
    examples: [
      { ja: '四人', ko: '요닌 (4명)' },
      { ja: '七時', ko: '시치지/나나지 (7시)' },
      { ja: '九時', ko: '쿠지 (9시)' },
      { ja: '十月', ko: '주우가쓰 (10월)' },
    ],
  },
];