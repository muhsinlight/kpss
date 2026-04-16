/**
 * OCR bozulmalarını ve gereksiz karakterleri temizleyen yardımcı fonksiyonlar.
 */
export function cleanMathString(str: string): string {
  if (!str) return str;
  return str
    .replace(/ğ+/g, 'ğ')
    .replace(/ı+/g, 'ı')
    .replace(/hesaplanmştğ/g, 'hesaplanmıştır')
    .replace(/hesaplanm\u015ft\u011f/g, 'hesaplanmıştır')
    .replace(/olmad\u011fına/g, 'olmadığına')
    .replace(/olmadğına/g, 'olmadığına')
    .replace(/m\u015ft\u011f\s+r/g, 'mıştır')
    .replace(/m\u015ft\u011f/g, 'mıştır') 
    .replace(/đ/g, 'ı')
    .replace(/\u0111/g, 'ı')
    .replace(/\\u011f+/g, '\\u011f') 
    .replace(/\\u0111+/g, '\\u0131')
    .replace(/\\u011f+\\u0131+/g, '\\u011f\\u0131')
    .replace(/f\\\\u011g\\u011f\\u011f\\u011f\\u0131/g, 'd\\u0131\\u011f\\u0131')
    .replace(/sayılard'/g, 'sayıları')
    .replace(/toplamd'/g, 'toplamı')
    .replace(/sayısdn/g, 'sayısın')
    .replace(/\\s{2,}/g, ' ')
    .trim();
}
