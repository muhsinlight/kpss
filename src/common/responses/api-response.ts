import { HttpStatus } from '@nestjs/common';

export class ApiResponse<T = any> {
  private status: 'success' | 'error' = 'success';
  private message = 'İstek başarıyla tamamlandı';
  private data?: T;
  private timestamp: string = new Date().toISOString();
  private httpStatus: number = HttpStatus.OK;

  success(message?: string, httpStatus?: number): this {
    this.status = 'success';
    if (message) this.message = message;
    if (httpStatus) this.httpStatus = httpStatus;
    return this;
  }

  error(message?: string, httpStatus?: number): this {
    this.status = 'error';
    if (message) this.message = message;
    if (httpStatus) this.httpStatus = httpStatus;
    return this;
  }

  setData(data?: T): this {
    if (data !== undefined) this.data = data;
    return this;
  }

  build() {
    const base = {
      status: this.status,
      message: this.message,
      timestamp: this.timestamp,
    };

    if (this.status === 'error') {
      return base;
    }

    return { ...base, data: this.data ?? null };
  }

  getStatus(): number {
    return this.httpStatus;
  }
}
