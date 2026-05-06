import { NicknameTheme } from './interfaces/nickname.interface';
const COSMIC: NicknameTheme = {
  adjectives: [
    'Yıldız',
    'Nebula',
    'Galaktik',
    'Kozmik',
    'Astral',
    'Lunar',
    'Solar',
    'Kuantum',
    'Süpernova',
    'Karadelik',
    'Foton',
    'Plazma',
    'Orbital',
  ],
  nouns: [
    'Gezgin',
    'Pilot',
    'Kaşif',
    'Kaptan',
    'Komutan',
    'Gözlemci',
    'Haritacı',
    'Mürettebat',
    'Öncü',
    'Nöbetçi',
    'Yolcu',
    'Seyyah',
    'Elçi',
  ],
};
const NATURE: NicknameTheme = {
  adjectives: [
    'Vahşi',
    'Sessiz',
    'Hızlı',
    'Gizli',
    'Gece',
    'Kar',
    'Buz',
    'Ateş',
    'Yağmur',
    'Fırtına',
    'Sis',
    'Şafak',
    'Alacakaranlık',
    'Rüzgar',
  ],
  nouns: [
    'Kartal',
    'Kurt',
    'Panter',
    'Şahin',
    'Baykuş',
    'Tilki',
    'Jaguar',
    'Çakal',
    'Doğan',
    'Atmaca',
    'Vaşak',
    'Leopar',
    'Puhu',
    'Kerkenez',
  ],
};
const WARRIOR: NicknameTheme = {
  adjectives: [
    'Çelik',
    'Demir',
    'Tunç',
    'Gölge',
    'Alev',
    'Şimşek',
    'Fırtına',
    'Kara',
    'Beyaz',
    'Kızıl',
    'Gümüş',
    'Altın',
    'Zırhlı',
    'Kadim',
  ],
  nouns: [
    'Savaşçı',
    'Şövalye',
    'Okçu',
    'Gladyatör',
    'Samuray',
    'Viking',
    'Centurion',
    'Nişancı',
    'Muhafız',
    'Komutan',
    'Kılıç',
    'Kalkan',
    'Yeniçeri',
    'Alperen',
    'Akıncı',
  ],
};
const MYSTIC: NicknameTheme = {
  adjectives: [
    'Gizemli',
    'Büyülü',
    'Kristal',
    'Safir',
    'Zümrüt',
    'Yakut',
    'Ametist',
    'Elmas',
    'Aytaşı',
    'Kehribar',
    'Obsidyen',
    'Opal',
    'Ejder',
  ],
  nouns: [
    'Büyücü',
    'Simyacı',
    'Kahin',
    'Bilge',
    'Şifacı',
    'Ruhçağıran',
    'Düşgören',
    'Yıldızbüken',
    'Zamanbekçi',
    'Işıkdokuyan',
    'Fısıltıcı',
    'Gölgeyürüyen',
    'Rüzgarsöyleyen',
  ],
};
const TECH: NicknameTheme = {
  adjectives: [
    'Dijital',
    'Siber',
    'Nano',
    'Mega',
    'Giga',
    'Tera',
    'Kuantum',
    'Kripto',
    'Neon',
    'Lazer',
    'Piksel',
    'Turbo',
    'Ultra',
    'Stealth',
  ],
  nouns: [
    'Hacker',
    'Kodcu',
    'Byte',
    'Çekirdek',
    'Modül',
    'Protokol',
    'Algoritma',
    'Matris',
    'Vektör',
    'Firewall',
    'Sentinel',
    'Ajan',
    'Operatör',
    'Mühendis',
  ],
};
const OCEAN: NicknameTheme = {
  adjectives: [
    'Derin',
    'Mavi',
    'Turkuaz',
    'Köpüklü',
    'Dalga',
    'Gel-git',
    'Okyanus',
    'Deniz',
    'Mercan',
    'İnci',
    'Amber',
    'Akvamarin',
  ],
  nouns: [
    'Korsan',
    'Kaptan',
    'Dümenci',
    'Dalgıç',
    'Denizci',
    'Amiral',
    'Fırtınacı',
    'Pusulacı',
    'Çapacı',
    'Yelkenci',
    'Dümenüstü',
    'Kalyoncu',
    'Levent',
  ],
};
const ALL_THEMES: NicknameTheme[] = [COSMIC, NATURE, WARRIOR, MYSTIC, TECH, OCEAN];
type NicknamePattern = (adj: string, noun: string) => string;
const PATTERNS: NicknamePattern[] = [
  (adj, noun) => `${adj}${noun}${randomNum(10, 99)}`,
  (adj, noun) => `${adj}-${noun}${randomNum(1, 99)}`,
  (adj, noun) => `${adj}_${noun}${randomNum(0, 9)}`,
  (adj, noun) => `${adj.toLowerCase()}${noun.toUpperCase()}${randomNum(10, 99)}`,
  (adj, noun) => `x${adj}${noun}x`,
  (adj, noun) => `${noun}.${adj}${randomNum(0, 9)}`,
  (adj, noun) => `${adj}${noun[0]}${randomNum(100, 999)}`,
  (_adj, noun) => `${noun}#${randomNum(1000, 9999)}`,
  (adj, _noun) => `${adj}${randomNum(1, 9)}${randomNum(1, 9)}${randomNum(1, 9)}`,
];
function randomNum(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}
function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}
export function generateNickname(): string {
  const theme = pickRandom(ALL_THEMES);
  const pattern = pickRandom(PATTERNS);
  const adj = pickRandom(theme.adjectives);
  const noun = pickRandom(theme.nouns);
  return pattern(adj, noun);
}
export function generateThemedNickname(themeIndex?: number): string {
  const theme = themeIndex !== undefined ? ALL_THEMES[themeIndex % ALL_THEMES.length] : pickRandom(ALL_THEMES);
  const pattern = pickRandom(PATTERNS);
  const adj = pickRandom(theme.adjectives);
  const noun = pickRandom(theme.nouns);
  return pattern(adj, noun);
}
export function getAvailableThemes(): string[] {
  return ['Kozmik', 'Doğa', 'Savaşçı', 'Gizemli', 'Teknoloji', 'Deniz'];
}
