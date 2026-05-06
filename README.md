# KPSS Backend

KPSS odakli bir egitim uygulamasinin NestJS tabanli backend servisidir. Proje; soru cozum, OCR, deneme sinavi, notlar, oyunlastirma, sohbet ve canli calisma odalari gibi modulleri tek API altinda toplar.

## Ozellikler

- JWT tabanli kimlik dogrulama ve yetkilendirme
- PostgreSQL + TypeORM ile kalici veri yonetimi
- Socket.IO ile gercek zamanli sohbet ve oda etkilesimi
- AI destekli cozum ve denetim akislar (Gemini)
- OCR ve TTS entegrasyonlari
- Notlar, pomodoro, istatistik ve oyunlastirma modulleri

## Teknoloji Yigini

- `NestJS`
- `TypeORM`
- `PostgreSQL` (`pg`)
- `Socket.IO`
- `Passport JWT`
- `@google/generative-ai`
- `@google-cloud/text-to-speech`
- `@aws-sdk/client-s3`

## Proje Yapisi

Temel moduller:

- `auth`, `users`, `profile`
- `lessons`, `quiz`, `trial-exam`, `math-questions`
- `ai-solver`, `ocr`, `audit`
- `notes`, `pomodoro`, `stats`, `gamification`
- `chat`, `friends`, `study-rooms`
- `storage`, `database`, `config`, `common`

Ana modul kaydi `src/app.module.ts` icinde yapilir.

## Kurulum

```bash
npm install
```

## Ortam Degiskenleri

Proje calismasi icin bir `.env` dosyasi gerekir. Kullanilan alanlar modullere gore degisir, tipik olarak:

- Veritabani baglanti bilgileri
- JWT secret ve sure ayarlari
- Google AI / TTS anahtarlari
- S3/R2 baglanti bilgileri

## Gelistirme

```bash
# Gelistirme modu
npm run start:dev

# Uretim build
npm run build

# Uretim calistirma
npm run start:prod
```

## Test ve Kod Kalitesi

```bash
# Unit test
npm run test

# Coverage
npm run test:cov

# E2E test
npm run test:e2e

# Lint
npm run lint
```

## Diger Scriptler

```bash
# OCR benchmark
npm run test:ocr

# Ses dosyasi uretimi
npm run generate:audio

# Seed
npm run seed
```
