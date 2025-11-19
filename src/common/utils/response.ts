import { Response } from 'express';
import { HttpStatus } from '@nestjs/common';
import { ApiResponse } from '../responses/api-response';

export function successResponse(
  res: Response,
  data?: any,
  message: string = 'Başarili',
  statusCode: number = HttpStatus.OK
) {
  const apiResponse = new ApiResponse().success(message, statusCode).setData(data).build();

  return res.status(statusCode).json(apiResponse);
}

export function errorResponse(
  res: Response,
  message: string = 'Bir hata oluştu',
  statusCode: number = HttpStatus.INTERNAL_SERVER_ERROR
) {
  const apiResponse = new ApiResponse().error(message, statusCode).build();

  return res.status(statusCode).json(apiResponse);
}
