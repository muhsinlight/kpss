export const OPTION_LABELS = ['a', 'b', 'c', 'd', 'e'];

export const ERROR_FRAGMENTS = [
  'GoogleGenerativeAI',
  'generativelanguage.googleapis.com',
  'Too Many Requests',
  'quota exceeded',
  'Gemini Error',
  '[GoogleGenerativeAI',
  'Error fetching from',
  'Please retry in',
];

export const CONTEXT_PHRASES = [
  'bu parça', 'parçaya göre', 'parçada', 'bu metne', 'metne göre', 
  'metinde', 'yukarıdaki', 'aşağıdaki', 'buna göre', 'unsurlardan', 
  'özelliklerden hangileri', 'buna bakarak', 'bu diyalog', 'bu tablo',
  'sıkıştırıldığında', 'sıkıştırma', 'sıkğırğ', 'tanımlanıyor', 
  'tanımlanan', 'kurala göre', 'kuralına göre'
];

export const DIRECT_ROOT_PHRASES = [
  'bu parçaya', 'bu parçada', 'parçaya göre', 'parçada', 'bu metne', 'bu metinde', 'metne göre', 'metinde'
];

export const ROMAN_OPTION_KEYWORDS = ['YALNIZ I', 'I VE II', 'I', 'II', 'III'];

export const QUICK_EXAM_NAME = 'Hızlandırılmış Deneme';
export const DEFAULT_QUICK_EXAM_LIMIT = 20;
export const MATH_QUESTION_LIMIT = 15;
export const FETCH_MULTIPLIER = 2;

export const LATEX_INDICATORS = ['\\frac', '\\sqrt', '\\int', '\\sum', '\\lim'];

export const REGEX_PATTERNS = {
  UNICODE_ERROR: /\\u[0-9a-fA-F]{3,4}/,
  SINGLE_LETTER_PADDING: /(?:^|\s)[a-zA-ZçğıöşüÇĞİÖŞÜ](?:\s+[a-zA-ZçğıöşüÇĞİÖŞÜ]){4,}(?:\s|$)/,
  ROMAN_ITEM_INDICATOR: /I[\.\-\)]|II[\.\-\)]|III[\.\-\)]|1[\.\-\)]|2[\.\-\)]/,
  QUESTION_NUMBER_CLEANER: /^\s*(?:\d+[\)\.\-]?\s*)+/,
};
