import { HttpStatus } from '@nestjs/common';

export class DatabaseResponse {
  static handle(error: any): { message: string; status: number } {
    switch (error.code) {
      case '23505': // Unique violation
        return {
          message: 'Bu kayıt zaten mevcut (Tekrarlanan Veri).',
          status: HttpStatus.CONFLICT,
        };
      case '23503': // Foreign key violation
        return {
          message: 'İlişkili veri bulunamadı veya geçersiz.',
          status: HttpStatus.BAD_REQUEST,
        };
      case 'ECONNREFUSED':
        return {
          message: 'Veritabanı bağlantısı sağlanamadı.',
          status: HttpStatus.SERVICE_UNAVAILABLE,
        };
      default:
        return {
          message: 'Veritabanı işlemi sırasında beklenmeyen bir hata oluştu.',
          status: HttpStatus.INTERNAL_SERVER_ERROR,
        };
    }
  }
}
