import { 
  ERROR_FRAGMENTS, 
  CONTEXT_PHRASES, 
  DIRECT_ROOT_PHRASES, 
  ROMAN_OPTION_KEYWORDS, 
  LATEX_INDICATORS, 
  REGEX_PATTERNS 
} from '../constants/trial-exam.constants';

export class QuestionValidator {
  static containsError(text: string): boolean {
    return ERROR_FRAGMENTS.some((f) => text.includes(f));
  }

  static isRomanOption(text: string): boolean {
    const up = text.toUpperCase();
    return ROMAN_OPTION_KEYWORDS.some(keyword => up.includes(keyword) || up === keyword);
  }

  static isValidQuestion(q: any): boolean {
    const text = String(q.content ?? q.question ?? '').trim();
    if (text.length < 15) return false;
    
    // Bozuk Unicode ve OCR padding hataları
    if (REGEX_PATTERNS.UNICODE_ERROR.test(text)) return false;
    if (REGEX_PATTERNS.SINGLE_LETTER_PADDING.test(text)) return false;

    const hasLatex = LATEX_INDICATORS.some(indicator => text.includes(indicator));
    if (hasLatex) return false;

    // Eksik Paragraf / Bağlam Kontrolü
    const lowerText = text.toLowerCase();
    const hasContextPhrase = CONTEXT_PHRASES.some(p => lowerText.includes(p));
    if (hasContextPhrase && text.length < 160) {
      return false; // Paragrafı/metni eksik, sadece soru kökü kalmış
    }

    // Doğrudan soru köküyle başlıyorsa (paragraf hiç yok demektir)
    const cleanedStart = lowerText.replace(REGEX_PATTERNS.QUESTION_NUMBER_CLEANER, '').trim();
    if (DIRECT_ROOT_PHRASES.some(p => cleanedStart.startsWith(p))) {
      return false;
    }

    const opts = q.options;
    if (!opts) return false;

    let validCount = 0;
    let hasRomanOpt = false;

    const validateOptStr = (str: string) => {
      const c = str.trim();
      if (c.length === 0 || this.containsError(c) || REGEX_PATTERNS.SINGLE_LETTER_PADDING.test(c)) return false;
      if (this.isRomanOption(c)) hasRomanOpt = true;
      return true;
    };

    if (Array.isArray(opts)) {
      const validOpts = opts.filter((o: any) => validateOptStr(String(o?.content ?? o?.value ?? o ?? '')));
      validCount = validOpts.length;
    } else if (typeof opts === 'object') {
      const values = Object.values(opts) as string[];
      const validOpts = values.filter((v) => validateOptStr(String(v)));
      validCount = validOpts.length;
    }

    if (validCount < 5) return false;

    if (hasRomanOpt) {
      const hasItemInText = REGEX_PATTERNS.ROMAN_ITEM_INDICATOR.test(text);
      if (!hasItemInText) return false;
    }

    return true;
  }
}
