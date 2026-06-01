# KPSS Backend

KPSS odaklı bir eğitim uygulamasının NestJS tabanlı backend servisidir. Soru çözüm, OCR, deneme sınavı, notlar, oyunlaştırma, sohbet ve canlı çalışma odaları gibi modülleri tek bir REST + WebSocket API altında toplar.

---

## İçindekiler

- [Özellikler](#özellikler)
- [Teknoloji Yığını](#teknoloji-yığını)
- [Proje Yapısı](#proje-yapısı)
- [Kurulum](#kurulum)
- [Ortam Değişkenleri](#ortam-değişkenleri)
- [Geliştirme](#geliştirme)
- [Docker ile Çalıştırma](#docker-ile-çalıştırma)
- [Test ve Kod Kalitesi](#test-ve-kod-kalitesi)
- [Diğer Scriptler](#diğer-scriptler)

---

## Özellikler

- JWT tabanlı kimlik doğrulama ve rol bazlı yetkilendirme
- PostgreSQL + TypeORM ile kalıcı veri yönetimi
- Socket.IO ile gerçek zamanlı sohbet ve canlı çalışma odaları
- Gemini AI destekli soru çözümü ve akıllı pratik seansları
- OCR ile görüntüden soru tanıma ve benchmark altyapısı
- Google TTS ve Fish Audio entegrasyonu ile ses üretimi
- AWS S3 / Cloudflare R2 ile dosya depolama
- Pomodoro zamanlayıcı, istatistik takibi ve oyunlaştırma sistemi
- Topluluk (gönderi & yorum), arkadaşlık ve doğrudan mesajlaşma
- Throttling, audit log ve merkezi hata yönetimi
- Winston tabanlı yapılandırılmış loglama
- Docker ile tek komutla ayağa kalkabilen ortam

---

## Teknoloji Yığını

| Katman | Teknoloji |
|---|---|
| Framework | NestJS 11 |
| Dil | TypeScript 6 |
| ORM | TypeORM 0.3 |
| Veritabanı | PostgreSQL 16 |
| Gerçek Zamanlı | Socket.IO 4 |
| Kimlik Doğrulama | Passport JWT |
| AI | @google/generative-ai (Gemini) |
| TTS | @google-cloud/text-to-speech, Fish Audio |
| Depolama | AWS S3 SDK v3 |
| Paket Yöneticisi | pnpm 10 |
| Konteyner | Docker + Docker Compose |

---

## Proje Yapısı

```
src/
├── ai-solver/        # Gemini destekli soru çözümü ve akıllı pratik seansları
├── audit/            # Audit log kaydı ve aksiyonlar
├── auth/             # JWT kimlik doğrulama, guard'lar, strateji
├── chat/             # Gerçek zamanlı sohbet (Gateway + REST) ve Gemini entegrasyonu
├── common/           # Sabitler, filtreler, yardımcı fonksiyonlar, yanıt tipleri
├── community/        # Gönderi ve yorum sistemi
├── config/           # Uygulama konfigürasyon modülü
├── database/         # TypeORM bağlantısı ve migration'lar
├── friends/          # Arkadaşlık istekleri ve yönetimi
├── gamification/     # Günlük hedefler, puan ve rozet sistemi
├── lessons/          # KPSS ders ve konu içerikleri
├── math-questions/   # Matematik soru modülü
├── news/             # Haber akışı
├── notes/            # Kişisel not alma
├── ocr/              # Görüntüden metin tanıma
├── pomodoro/         # Pomodoro zamanlayıcı
├── profile/          # Kullanıcı profili yönetimi
├── quiz/             # Test ve soru çözme akışı
├── scripts/          # OCR benchmark, ses üretimi, seed scriptleri
├── stats/            # Kullanıcı istatistikleri
├── storage/          # S3/R2 dosya yükleme ve yönetimi
├── study-rooms/      # Canlı çalışma odaları (WebSocket)
├── trial-exam/       # Deneme sınavı modülü
├── types/            # Paylaşılan TypeScript tipleri
└── users/            # Kullanıcı CRUD ve yönetimi
```

---

## Kurulum

**Gereksinimler:** Node.js 20+, pnpm 10+, PostgreSQL 16+

```bash
# Bağımlılıkları yükle
pnpm install

# .env dosyasını oluştur
cp .env.example .env  # veya aşağıdaki değişkenleri manuel ekle
```

---

## Ortam Değişkenleri

Proje kökünde bir `.env` dosyası oluşturun. Aşağıdaki değişkenler kullanılmaktadır:

```env
# Uygulama
PORT=8000
FRONTEND_URLS=http://localhost:8081

# Veritabanı
DATABASE_URL=postgresql://postgres:root@localhost:5432/kpss

# JWT
JWT_SECRET=your_jwt_secret
JWT_EXPIRATION=7d

# Google AI (Gemini)
GOOGLE_AI_API_KEY=your_gemini_api_key

# Google Cloud TTS
GOOGLE_APPLICATION_CREDENTIALS=path/to/service-account.json

# AWS S3 / Cloudflare R2
AWS_ACCESS_KEY_ID=your_access_key
AWS_SECRET_ACCESS_KEY=your_secret_key
AWS_REGION=auto
AWS_S3_BUCKET=your_bucket_name
AWS_ENDPOINT_URL=https://your-r2-endpoint  # R2 kullanıyorsanız

# Fish Audio TTS (opsiyonel)
FISH_AUDIO_API_KEY=your_fish_audio_key
```

---

## Geliştirme

```bash
# Geliştirme modu (hot-reload)
pnpm start:dev

# Debug modu
pnpm start:debug

# Üretim build
pnpm build

# Üretim çalıştırma
pnpm start:prod
```

API varsayılan olarak `http://localhost:8000` adresinde çalışır.

---

## Docker ile Çalıştırma

Docker Compose, PostgreSQL veritabanı ve backend servisini birlikte ayağa kaldırır.

```bash
# Tüm servisleri başlat
docker compose up -d

# Logları takip et
docker compose logs -f backend

# Servisleri durdur
docker compose down
```

Servisler:

| Servis | Port | Açıklama |
|---|---|---|
| `backend` | 8000 | NestJS API |
| `db` | 5432 | PostgreSQL 16 |

> Backend, veritabanı sağlıklı hale gelene kadar bekler (`healthcheck`).

---

## Test ve Kod Kalitesi

```bash
# Unit testler
pnpm test

# Watch modunda testler
pnpm test:watch

# Coverage raporu
pnpm test:cov

# E2E testler
pnpm test:e2e

# Lint (otomatik düzeltme ile)
pnpm lint

# Kod formatlama
pnpm format
```

---

## Diğer Scriptler

```bash
# OCR doğruluk benchmark'ı çalıştır
pnpm test:ocr

# Tüm ses dosyalarını üret (TTS)
pnpm generate:audio

# Veritabanını seed verisiyle doldur
pnpm seed
```
