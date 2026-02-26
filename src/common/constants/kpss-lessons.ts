export enum KpssLesson {
  Turkce = 'TURKCE',
  Matematik = 'MATEMATIK',
  Geometri = 'GEOMETRI',
  GenelYetenek = 'GENEL_YETENEK',
  Tarih = 'TARIH',
  Cografya = 'COGRAFYA',
  Vatandaslik = 'VATANDASLIK',
  GuncelBilgiler = 'GUNCEL_BILGILER',
  GenelKultur = 'GENEL_KULTUR',
}

export const KPSS_LESSON_DETAILS: Record<
  KpssLesson,
  { displayName: string; questionCount: number; partOf?: KpssLesson }
> = {
  [KpssLesson.Turkce]: {
    displayName: 'Türkçe',
    questionCount: 30,
    partOf: KpssLesson.GenelYetenek,
  },
  [KpssLesson.Matematik]: {
    displayName: 'Matematik',
    questionCount: 26,
    partOf: KpssLesson.GenelYetenek,
  },
  [KpssLesson.Geometri]: {
    displayName: 'Geometri',
    questionCount: 4,
    partOf: KpssLesson.GenelYetenek,
  },
  [KpssLesson.GenelYetenek]: {
    displayName: 'Genel Yetenek',
    questionCount: 60,
  },
  [KpssLesson.Tarih]: {
    displayName: 'Tarih',
    questionCount: 27,
    partOf: KpssLesson.GenelKultur,
  },
  [KpssLesson.Cografya]: {
    displayName: 'Coğrafya',
    questionCount: 18,
    partOf: KpssLesson.GenelKultur,
  },
  [KpssLesson.Vatandaslik]: {
    displayName: 'Vatandaşlık',
    questionCount: 9,
    partOf: KpssLesson.GenelKultur,
  },
  [KpssLesson.GuncelBilgiler]: {
    displayName: 'Güncel Bilgiler',
    questionCount: 6,
    partOf: KpssLesson.GenelKultur,
  },
  [KpssLesson.GenelKultur]: {
    displayName: 'Genel Kültür',
    questionCount: 60,
  },
};

