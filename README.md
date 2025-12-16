# 🚀 AI-Powered KPSS Assistant Backend

Bu proje, KPSS (Kamu Personeli Seçme Sınavı) hazırlık sürecini yapay zeka ile kişiselleştiren, verimliliği artıran ve oyunlaştıran (gamification) gelişmiş bir backend API servisidir.

> **Motto:** Sadece çalışmak yetmez, akıllı çalışmak gerekir. 💡

---

## 🔥 Öne Çıkan Özellikler

### 🤖 1. Yapay Zeka (AI) Entegrasyonu
*   **Akıllı Soru Üretimi:** *Google Gemini AI* kullanarak, seçtiğiniz konudan (Örn: "Osmanlı Kuruluş Dönemi") anında özgün, müfredata uygun ve açıklamalı sorular üretir.
*   **Sohbet Asistanı:** Kullanıcının sorularını doğal dilde yanıtlar, eğitim koçu gibi davranır.
*   **RAG (Retrieval-Augmented Generation):** Veritabanındaki binlerce soruyu tarayıp, benzer soruları ve çözümleri getirir.

### 🎮 2. Oyunlaştırma (Gamification) & Görev Sistemi
*   **XP ve Level Sistemi:** Her bir dakikalık çalışma 1 XP, her doğru cevap 10 XP kazandırır. Level atladıkça ödül puanları toplanır.
*   **Günlük Görevleri:** Sistem her gün otomatik görev atar (Örn: "Bugün 20 soru çöz").
*   **Strategy Pattern Mimarisi:** Görev tipleri SOLID prensiplerine uygun olarak genişletilebilir handlers (`QuestionGoalHandler`, `StudyGoalHandler`) ile yönetilir.

### 🍅 3. Verimlilik Araçları
*   **Pomodoro Sayacı:** Kişiselleştirilebilir çalışma/mola süreleri.
*   **12 Saat Uyarısı:** Öğrencinin sağlığı için günlük çalışma süresi 12 saati geçerse sistem akıllı uyarı verir.
*   **İstatistik Takibi:** Hangi dersten ne kadar başarılı olunduğu detaylı grafik verileriyle sunulur.

### 🛡️ 4. Güvenlik ve Altyapı
*   **JWT Auth:** Güvenli kimlik doğrulama.
*   **Winston Logger:** Profesyonel, renkli ve yapılandırılmış log yönetimi.
*   **Global Response Wrapper:** Tüm API cevapları standart `{ status: 'success', data: ... }` formatındadır.

---

## 🛠️ Teknoloji Yığını

| Teknoloji | Amaç |
|_|_|
| **NestJS** | Ana Framework (Modüler & Scalable) |
| **Google Gemini AI** | Üretken Yapay Zeka (LLM) |
| **PostgreSQL** | İlişkisel Veritabanı |
| **TypeORM** | ORM (Veritabanı Yönetimi) |
| **JWT (Passport)** | Kimlik Doğrulama |
| **Winston** | Gelişmiş Loglama |
| **TypeScript** | Tip Güvenliği |

---

## 🚀 Kurulum ve Çalıştırma

### 1. Projeyi Klonlayın
```bash
git clone https://github.com/username/kpss-backend.git
cd kpss-backend
```

### 2. Bağımlılıkları Yükleyin
```bash
npm install
```

### 3. Çevresel Değişkenleri (.env) Ayarlayın
Ana dizinde `.env` dosyası oluşturun ve aşağıdaki ayarları yapın:
```env
DB_HOST=localhost
DB_PORT=5432
DB_USERNAME=postgres
DB_PASSWORD=sifreniz
DB_DATABASE=kpss_db
JWT_SECRET=gizli_anahtar_kelimeniz
GEMINI_API_KEY=google_gemini_api_key
```

### 4. Admin Kullanıcısı Oluşturma (Seed)
İlk çalıştırmada veritabanına admin kullanıcısı eklemek için:
```bash
npm run seed
```
*(Admin: `admin@kpss.com` / `Password123.`)*

### 5. Uygulamayı Başlatın
```bash
# Geliştirme (Development) Modu
npm run start:dev
```
API adresi: `http://localhost:3000/api`

---

## 📂 Proje Mimarisi

Bu proje **Modüler Mimari** kullanılarak tasarlanmıştır. Her özellik kendi modülünde, kendi sorumluluğundadır (SRP).

```
src/
├── app.module.ts          # Ana Modül
├── auth/                  # Kimlik Doğrulama
├── chat/                  # AI Sohbet & Gemini Servisi
├── common/                # Ortak Yardımcı Sınıflar (Response, Logger)
├── gamification/          # Oyunlaştırma (Strategy Pattern Burada!)
│   ├── handlers/          # Görev İşleyiciler (StudyGoal, QuestionGoal)
│   ├── xp-system.ts       # XP Hesaplama Motoru
│   └── ...
├── pomodoro/              # Pomodoro Sayacı
├── quiz/                  # Soru Üretim Modülü
├── stats/                 # İstatistik & Analiz
└── users/                 # Kullanıcı Yönetimi
```

---

## ✨ API Endpoints (Örnekler)

### 🧩 Quiz (Soru Üret)
*   **POST** `/api/quiz/generate`
*   Body: `{ "topic": "Matematik Türev" }`

### 📊 İstatistik Ekle
*   **POST** `/api/stats/add`
*   Body: `{ "lesson": "Tarih", "correct": 10, "incorrect": 2, "empty": 0 }`
*   *Bu istek sonrası hem istatistik güncellenir hem de Gamification servisi tetiklenerek XP ve Görev ilerlemesi hesaplanır.*

### 🎯 Günlük Görevler
*   **GET** `/api/gamification/daily-goals`

---

## 👨‍💻 Geliştirici Notları
Kod kalitesini korumak için **SOLID** prensiplerine sıkı sıkıya bağlı kalınmıştır. Özellikle `GamificationModule` genişletilebilir olması için **Strategy Design Pattern** ile kurgulanmıştır.

---
*KPSS Asistanı - Başarıya giden yolda akıllı yardımcınız.*
