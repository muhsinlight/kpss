# KPSS Asistanı Backend Projesi

Bu proje, KPSS (Kamu Personeli Seçme Sınavı) hazırlık öğrencileri için geliştirilmiş, yapay zeka destekli kapsamlı bir backend uygulamasıdır. NestJS framework'ü kullanılarak geliştirilmiştir.

## 🚀 Özellikler

Proje modüler bir yapıda olup aşağıdaki temel yeteneklere sahiptir:

### 1. 📝 Deneme Sınavı Modülü (`trial-exam`)
- Deneme sınavları oluşturma ve yönetme.
- Sınavlara soru ekleme.
- Öğrenci cevaplarını otomatik değerlendirme.
- Doğru, yanlış, boş sayısı ve net hesabı (4 yanlış 1 doğruyu götürür kuralı ile).

### 2. 🎮 Oyunlaştırma (Gamification)
- **Günlük Görevler:** "30 dakika ders çalış", "20 soru çöz" gibi günlük hedefler.
- **XP ve Seviye Sistemi:** Tamamlanan görevlerle XP kazanma ve seviye atlama.
- **Ödül Sistemi:** Puan ve başarımlar.
- *Teknik Detay:* Farklı görev tiplerini yönetmek için Strategy Tasarım Deseni kullanılmıştır.

### 3. 🤖 Yapay Zeka Destekli Matematik Çözücü (`math-solver`)
- **Gemini AI Entegrasyonu:** Matematik sorularını adım adım çözer.
- **RAG (Retrieval-Augmented Generation):** Veritabanındaki benzer çözülmüş soruları bularak (Vektör Benzerliği ile) yapay zekaya bağlam sağlar, böylece daha doğru çözümler üretir.
- Soruların konusunu ve zorluğunu otomatik analiz eder.

### 4. 📷 OCR (Optik Karakter Tanıma) (`ocr`)
- `tesseract.js` kullanarak yüklenen resimlerden metinleri okur.
- Fiziksel soru kitapçıklarındaki soruları dijitalleştirmek için kullanılır.

### 5. 🧠 Akıllı Asistan ve Soru Üretimi (`chat`)
- Google Gemini API kullanarak KPSS formatında 5 şıklı özgün sorular üretir.
- Öğrencilerle sohbet edebilir, konu anlatımı yapabilir.
- Yazım hatalarını düzelterek soruları analiz eder.

### 6. Diğer Modüller
- **Auth:** JWT tabanlı güvenli kimlik doğrulama.
- **Pomodoro:** Ders çalışma süresini takip eden zamanlayıcı.
- **İstatistikler:** Öğrenci gelişim raporları.
- **Sohbet:** Socket.io ile gerçek zamanlı iletişim altyapısı.

## 🛠 Kullanılan Teknolojiler

- **Framework:** [NestJS](https://nestjs.com/)
- **Dil:** TypeScript
- **Veritabanı:** PostgreSQL (TypeORM ile)
- **Yapay Zeka:** Google Gemini API
- **OCR:** Tesseract.js
- **Gerçek Zamanlı İletişim:** Socket.io

## ⚙️ Kurulum ve Çalıştırma

1. **Bağımlılıkları Yükleyin:**
   ```bash
   npm install
   ```

2. **Çevresel Değişkenleri Ayarlayın:**
   Kök dizindeki `.env` dosyasını düzenleyin (Veritabanı bağlantısı ve `GEMINI_API_KEY` gereklidir).

3. **Uygulamayı Başlatın:**
   ```bash
   # Geliştirme modu
   npm run start:dev
   
   # Production modu
   npm run start:prod
   ```

4. **Test:**
   ```bash
   npm run test
   ```

## 📂 Proje Yapısı

- `src/auth` - Kimlik doğrulama işlemleri.
- `src/trial-exam` - Deneme sınavı yönetimi.
- `src/gamification` - Oyunlaştırma ve ödül sistemi.
- `src/math-solver` - Yapay zeka ile matematik çözümü.
- `src/ocr` - Resimden metin okuma.
- `src/chat` - Gemini AI servisi ve soru üretimi.
