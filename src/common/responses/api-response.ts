import { HttpStatus } from '@nestjs/common';

type ResponseStatus = 'success' | 'error';

export class ApiResponse<T = any> {
  private status: ResponseStatus = 'success';
  private message = 'İstek başarıyla tamamlandı';
  private data?: T;
  private errorDetails?: any;
  private httpStatus: number = HttpStatus.OK;


  success(message?: string, httpStatus: number = HttpStatus.OK): this {
    this.status = 'success';
    this.message = message ?? this.message;
    this.httpStatus = httpStatus;
    return this;
  }
  error(
    message: string = 'Bir hata oluştu',
    httpStatus: number = HttpStatus.BAD_REQUEST,
    errorDetails?: any,
  ): this {
    this.status = 'error';
    this.message = message;
    this.httpStatus = httpStatus;
    this.errorDetails = errorDetails;
    return this;
  }

  setData(data: T): this {
    this.data = data;
    return this;
  }

  build() {
    const base = {
      status: this.status,
      message: this.message,
      timestamp: new Date().toISOString(), 
      httpStatus: this.httpStatus, 
    };

    if (this.status === 'error') {
      return {
        ...base,
        error: this.errorDetails ?? null,
      };
    }
    return {
      ...base,
      data: this.data ?? null,
    };
  }
  getStatus(): number {
    return this.httpStatus;
  }
}