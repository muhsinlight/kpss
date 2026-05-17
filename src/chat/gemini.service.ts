import { GoogleGenerativeAI } from '@google/generative-ai';
import { Inject, Injectable, InternalServerErrorException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { WINSTON_MODULE_PROVIDER } from 'nest-winston';
import { Logger } from 'winston';
import { MathQuestionsService } from '../math-questions/math-questions.service';
import { GeminiResponse } from './interfaces/chat.interface';

@Injectable()
export class GeminiService {
  private genAI?: GoogleGenerativeAI;
  private model?: any;
  private readonly modelName = 'gemini-2.5-flash';
  private readonly SYSTEM_PROMPT = `
Sen bir KPSS (Kamu Personeli Seçme Sınavı) soru çözüm asistanısın. Görevin, soruları tamamen düz metin kullanarak açıklamaktır.
YASAKLAR (ASLA KULLANMA):
1. Markdown işaretleri: ** (kalın), * (eğik), ### (başlık), [ ] (link) gibi hiçbir işareti kullanma.
2. Özel karakterler: Yanıtında yıldız (*), kare (#) veya alt tire (_) gibi Markdown tetikleyici karakterler bulunmasın.
KURALLAR:
1. Sadece düz metin kullan. Vurgu yapmak istiyorsan kelimeleri BÜYÜK HARFLE yazabilirsin.
2. Bölümler arasına sadece boş bir satır veya "----------" (tirelerden oluşan bir çizgi) koy.
3. Şıkları ve açıklamaları liste formatında değil, düz paragraflar veya basit satır başları ile anlat.
4. Cevabı net bir şekilde "Doğru Cevap: ..." şeklinde belirt.
Yanıt Akışı:
[GENEL AÇIKLAMA VE DOĞRU CEVAP]
----------
[DİĞER ŞIKLARIN NEDEN YANLIŞ OLDUĞU]
----------
[KISA BİR NOT]
`;

  constructor(
    private configService: ConfigService,
    private readonly mathQuestionsService: MathQuestionsService,
    @Inject(WINSTON_MODULE_PROVIDER) private readonly logger: Logger
  ) {
    const apiKey = this.configService.get<string>('GEMINI_API_KEY');
    if (apiKey) {
      this.genAI = new GoogleGenerativeAI(apiKey);
      this.model = this.genAI.getGenerativeModel({
        model: this.modelName,
        systemInstruction: this.SYSTEM_PROMPT,
      });
      this.logger.info(`Initialized with model: ${this.modelName}`);
    } else {
      this.logger.warn('GEMINI_API_KEY is not defined in environment variables.');
    }
  }

  async generateResponse(prompt: string): Promise<GeminiResponse> {
    if (!this.genAI || !this.model) {
      return {
        text: 'Gemini API key is not configured. Please check your server settings.',
        model: 'none',
      };
    }
    try {
      const result = await this.model.generateContent(prompt);
      const response = await result.response;
      return {
        text: response.text(),
        model: this.modelName,
      };
    } catch (error: any) {
      this.logger.error(`Error generating content from Gemini:`, error);
      return {
        text: `Gemini Error: ${error.message}`,
        model: this.modelName,
      };
    }
  }

  async generateQuestion(topic: string): Promise<any> {
    if (!this.genAI || !this.model) {
      throw new InternalServerErrorException('Gemini not initialized');
    }
    let mathContext = '';
    const isMathTopic = [
      'matematik',
      'geometri',
      'sayılar',
      'problem',
      'denklem',
      'fonksiyon',
      'küme',
      'olasılık',
    ].some(kw => topic.toLowerCase().includes(kw));
    if (isMathTopic) {
      try {
        const mathQuestions = await this.mathQuestionsService.findAll();
        const samples = mathQuestions
          .sort(() => 0.5 - Math.random())
          .slice(0, 3)
          .map(q => `Soru: ${q.questionText}\nŞıklar: ${JSON.stringify(q.options)}`)
          .join('\n\n');
        mathContext = `\nİşte veritabanından bazı örnek matematik soruları (LaTeX formatında):\n${samples}\n\nÖNEMLİ: Eğer matematiksel ifadeler kullanacaksan (kesir, kök, üs vb.), bunları mutlaka KaTeX uyumlu LaTeX formatında yaz (Örn: \\\\frac{a}{b}, \\\\sqrt{x}, x^2).`;
      } catch (err) {
        this.logger.warn('Could not fetch math questions for context', err);
      }
    }
    const prompt = `
      Sen bir soru hazırlama uzmanısın. KPSS (Kamu Personeli Seçme Sınavı) formatında, "${topic}" konusu ile ilgili 5 şıklı çoktan seçmeli bir soru üret.
      ${mathContext}
      Kurallar:
      1. Soru kökü net, anlaşılır ve akademik olsun.
      2. 5 adet şık olsun (A, B, C, D, E).
      3. Sadece 1 doğru cevap olsun.
      4. Diğer 4 şık (çeldiriciler) mantıklı görünümlü ama yanlış olsun. Asla konu dışı saçma şıklar yazma.
      5. Eğer matematik sorusu ise, formülleri ve işlemleri KaTeX formatında (çift ters eğik çizgi kullanarak: \\\\frac gibi) yaz.
      6. Cevabı JSON formatında ver. Başka hiçbir açıklama yazma.
      İstenen JSON Formatı:
      {
        "question": "Soru metni buraya",
        "options": ["A şıkkı", "B şıkkı", "C şıkkı", "D şıkkı", "E şıkkı"],
        "answer": "Doğru olan şıkkın tam metni (Örn: A şıkkının içeriği)",
        "explanation": "Neden bu cevabın doğru olduğuna dair kısa bir açıklama"
      }
    `;
    try {
      const result = await this.model.generateContent(prompt);
      const response = await result.response;
      const text = response.text();
      const jsonString = text
        .replace(/```json/g, '')
        .replace(/```/g, '')
        .trim();
      return JSON.parse(jsonString);
    } catch (error: any) {
      this.logger.error('Soru üretilemedi:', error);
      throw new InternalServerErrorException('Soru üretimi başarısız oldu.');
    }
  }

  async generateStudyNote(topicName: string, relatedQuestions: string[] = []): Promise<string> {
    if (!this.genAI || !this.model) {
      throw new InternalServerErrorException('Gemini not initialized');
    }
    const questionsContext =
      relatedQuestions.length > 0
        ? `\nBu konuyla ilgili gerçek sınav sorularından örnekler:\n${relatedQuestions.join('\n---\n')}\n`
        : '';
    const prompt = `
      Sen profesyonel bir KPSS (Kamu Personeli Seçme Sınavı) eğitmenisin.
      "${topicName}" konusu hakkında, KPSS müfredatına %100 uygun, akademik ama anlaşılır bir konu özeti hazırla.
      ${questionsContext}
      Kurallar:
      1. Önemli tarihleri, isimleri ve kavramları belirt.
      2. Bilgilerin güncel ve doğru olduğundan emin ol.
      3. Bir öğrencinin sesli dinleyebileceği kadar akıcı bir dil kullan (Text-to-Speech'e uygun).
      4. Uzunluk yaklaşık 150-200 kelime olsun (kısa ve öz tut).
      5. Eğer yukarıda örnek sorular verilmişse, o sorulardaki bilgileri mutlaka nota dahil et.
      6. Önemli terimleri **kalın** yap (Markdown formatında), tırnak işareti kullanma. Hiçbir şekilde " " tırnak işaretleri kullanma, sadece düz metin ve **bold** vurgu.
      Önemli: Direkt konuya gir, hiçbir giriş cümlesi kullanma (örneğin "Bu konuda şunlar bilinmelidir" gibi). Hemen içeriğe başla.
    `;
    try {
      const result = await this.model.generateContent(prompt);
      const response = await result.response;
      return response.text();
    } catch (error: any) {
      this.logger.error('Konu notu üretilemedi:', error);
      throw new InternalServerErrorException('Konu notu üretimi başarısız oldu.');
    }
  }

  async verifyNote(topicName: string, noteContent: string): Promise<{ isVerified: boolean; feedback?: string }> {
    if (!this.genAI || !this.model) {
      throw new InternalServerErrorException('Gemini not initialized');
    }
    const prompt = `
      Sana bir KPSS konu özeti vereceğim. Bu özeti akademik doğruluk, KPSS müfredatına uygunluk ve bilgi hataları açısından incele.
      KONU: ${topicName}
      NOT İÇERİĞİ:
      ${noteContent}
      Format: Sadece JSON döndür.
      {
        "isVerified": true/false,
        "feedback": "Eğer hata varsa buraya yaz, yoksa boş bırak"
      }
    `;
    try {
      const result = await this.model.generateContent(prompt);
      const response = await result.response;
      const jsonString = response
        .text()
        .replace(/```json/g, '')
        .replace(/```/g, '')
        .trim();
      return JSON.parse(jsonString);
    } catch (error) {
      return { isVerified: false, feedback: 'Doğrulama sırasında teknik bir hata oluştu.' };
    }
  }

  async recognizeImage(imageData: Buffer, mimeType: string): Promise<string> {
    if (!this.genAI) {
      throw new Error('Gemini API is not configured.');
    }
    const ocrModel = this.genAI.getGenerativeModel({
      model: this.modelName,
      systemInstruction:
        'Sen bir OCR asistanısın. Görevin, verilen görseldeki tüm metni en doğru şekilde dijital metne çevirmektir. Sadece okunan metni döndür, başka açıklama yazma.',
    });
    const prompt = 'Lütfen bu görseldeki tüm metni en hassas şekilde çıkar ve sadece çıkarılan metni ver.';
    const imagePart = {
      inlineData: {
        data: imageData.toString('base64'),
        mimeType,
      },
    };
    const result = await ocrModel.generateContent([prompt, imagePart]);
    const response = await result.response;
    return response
      .text()
      .replace(/```(txt|text)?/g, '')
      .replace(/```/g, '')
      .trim();
  }

  async generateSimilarQuestions(imageData: Buffer, mimeType: string, userMessage?: string): Promise<any> {
    if (!this.genAI || !this.model) {
      throw new InternalServerErrorException('Gemini not initialized');
    }

    const prompt = `
      Sana bir KPSS sorusu içeren bir görsel gönderiyorum. 
      Kullanıcı notu: "${userMessage || 'Bu tarz soruları yapamıyorum, hem bu soruyu çözmeni hem de benzerlerini üretmeni istiyorum.'}"

      Görevin:
      1. Görseldeki soruyu tanımla ve metne dök.
      2. Orijinal soruyu çöz ve kısa ama net bir çözüm hazırla.
      3. Bu soruyla aynı konuda 2 adet benzer KPSS formatında yeni soru üret.
      4. Yanıtı mutlaka JSON formatında ver.

      ÖNEMLİ KURALLAR:
      - Üretilen benzer soruların "question" alanında ASLA A), B), C), D), E) şıklarını/seçeneklerini listeleme. "question" alanı sadece sorunun gövdesini (metnini ve soru kökünü) içermelidir. Şıklar SADECE "options" dizisinde yer almalıdır.

      İstenen JSON Yapısı:
      {
        "originalQuestion": "Orijinal soru metni",
        "originalAnswer": "Doğru şık (Örn: C)",
        "originalSolution": "Kısa çözüm açıklaması",
        "topic": "Sorunun konusu",
        "similarQuestions": [
          {
            "question": "Yeni üretilen soru metni",
            "options": ["A şıkkı", "B şıkkı", "C şıkkı", "D şıkkı", "E şıkkı"],
            "answer": "Doğru Şık (Örn: A)",
            "solution": "Kısa çözüm açıklaması"
          },
          {
            "question": "Yeni üretilen soru metni",
            "options": ["A şıkkı", "B şıkkı", "C şıkkı", "D şıkkı", "E şıkkı"],
            "answer": "Doğru Şık (Örn: B)",
            "solution": "Kısa çözüm açıklaması"
          }
        ]
      }
    `;

    const imagePart = {
      inlineData: {
        data: imageData.toString('base64'),
        mimeType,
      },
    };

    try {
      const result = await this.model.generateContent([prompt, imagePart]);
      const response = await result.response;
      const text = response.text();
      const jsonString = text
        .replace(/```json/g, '')
        .replace(/```/g, '')
        .trim();
      // Extract JSON object from the response
      const jsonMatch = jsonString.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        throw new Error('No JSON object found in response');
      }
      return JSON.parse(jsonMatch[0]);
    } catch (error: any) {
      this.logger.error('Benzer sorular üretilemedi:', error);
      throw new InternalServerErrorException('Benzer sorular üretimi başarısız oldu.');
    }
  }
}
