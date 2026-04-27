# 🚀 KPSS Asistanı Backend Projesi

Bu proje, KPSS (Kamu Personeli Seçme Sınavı) hazırlık öğrencileri için geliştirilmiş, **yapay zeka destekli** kapsamlı bir backend uygulamasıdır. NestJS framework'ü ve PostgreSQL veritabanı kullanılarak modern mimari prensipleriyle geliştirilmiştir.

---

## ✨ Temel Özellikler

### 1. 🤖 Yapay Zeka Çözüm ve Kalite Denetimi
- **AI Solver (Önbellekli):** Zorlanılan soruları Gemini AI ile adım adım çözer. Çözümler veritabanında saklanır (Cache).
- **AI Quality Audit:** Veritabanındaki soruları otomatik olarak tarar; OCR hatalarını, yarım kalmış metinleri ve reklam içeriklerini tespit ederek temizler.
- **RAG Desteği:** Matematik sorularında benzer çözümleri bularak AI'ya bağlam sağlar.

### 2. 👥 Sosyal Çalışma ve Etkileşim
- **Sosyal Çalışma Odaları:** Socket.io ile gerçek zamanlı, **YouTube video senkronizasyonlu** ve sohbet destekli çalışma alanları.
- **Arkadaşlık Sistemi:** Rastgele takma isimler (**Nicknames**) ile anonim veya arkadaş tabanlı çalışma ağı.
- **Liderlik Tablosu:** XP ve Seviye sistemi ile kullanıcılar arası tatlı rekabet.

### 3. 📝 Deneme Sınavı ve Hızlandırılmış Testler
- **Hızlı Pratik:** 20 soruluk hızlandırılmış denemeler.
- **Otomatik Değerlendirme:** 4 yanlış 1 doğruyu götürür hesaplaması ve konu bazlı başarı takibi.
- **Veri Aktarımı:** JSON formatındaki sınavlardan otomatik soru içe aktarma.

### 4. 🎮 Oyunlaştırma ve Araçlar
- **XP ve Seviye:** Çözülen her soru ve tamamlanan oda süresi ile tecrübe puanı kazanımı.
- **Sesli Notlar:** Konu özetlerini Google TTS ile dinlenebilir ses dosyalarına dönüştürme.
- **Pomodoro:** Dahili odaklanma zamanlayıcısı.

---

## 🛠 Teknolojiler

- **Backend:** NestJS (TypeScript)
- **Veritabanı:** PostgreSQL + TypeORM
- **Yapay Zeka:** Google Gemini AI
- **Gerçek Zamanlı:** Socket.io (WebSockets)
- **Depolama:** AWS S3 (Medya dosyaları için)
- **Seslendirme:** Google Cloud Text-to-Speech

---

## ⚙️ Kurulum ve Çalıştırma

### 1. Bağımlılıkları Yükleyin
```bash
npm install
```

### 2. Ortam Değişkenlerini Ayarlayın
`.env` dosyasını oluşturun ve gerekli API anahtarlarını ekleyin (Gemini, Database, AWS).

### 3. Veritabanını Hazırlayın (Seed)
Başlangıç verilerini (Admin, Örnek Odalar, Test Kullanıcıları) yüklemek için:
```bash
npm run seed
```

### 4. Uygulamayı Başlatın
```bash
# Geliştirme modu
npm run start:dev
```

---

## 📂 Önemli Scriptler

| Komut | Açıklama |
| :--- | :--- |
| `npm run seed` | Veritabanını örnek verilerle doldurur. |
| `npx ts-node src/scripts/ai-quality-audit.ts` | AI ile soru kalite kontrolü yapar. |
| `npm run generate:audio` | Tüm konu notları için ses dosyaları oluşturur. |
| `npx ts-node src/scripts/import-yearly-kpss.ts` | Yıllık KPSS sorularını içe aktarır. |

---

## 🏗 Proje Yapısı

- `src/ai-solver` - AI çözüm ve önbellekleme.
- `src/study-rooms` - Gerçek zamanlı oda ve video senkronizasyonu.
- `src/gamification` - XP, Seviye ve Liderlik tablosu mantığı.
- `src/trial-exam` - Sınav ve soru yönetimi.
- `src/scripts` - Bakım ve veri yönetim scriptleri.

---

*Geliştirmeye devam ediyoruz... 🛠️*

