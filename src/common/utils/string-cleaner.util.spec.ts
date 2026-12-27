import { cleanMathString } from './string-cleaner.util';

describe('cleanMathString', () => {
  it('collapses extra spaces and tabs without changing line breaks', () => {
    expect(cleanMathString('  2   +\t\t3\n= 5  ')).toBe('2 + 3\n= 5');
  });

  it('preserves literal backslash sequences', () => {
    expect(cleanMathString('a \\ss b')).toBe('a \\ss b');
  });
});
