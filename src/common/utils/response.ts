import { Response } from 'express';
import { HttpStatus } from '@nestjs/common';
import { ApiResponse } from '../responses/api-response';
import { RESPONSE_MESSAGES } from '../constants/response-messages';
export function successResponse(
  res: Response,
  data?: any,
  message: string = RESPONSE_MESSAGES.SUCCESS,
  statusCode: number = HttpStatus.OK
) {
  const apiResponse = new ApiResponse().success(message, statusCode).setData(data).build();
  return res.status(statusCode).json(apiResponse);
}
export function errorResponse(
  res: Response,
  message: string = RESPONSE_MESSAGES.ERROR,
  statusCode: number = HttpStatus.INTERNAL_SERVER_ERROR
) {
  const apiResponse = new ApiResponse().error(message, statusCode).build();
  return res.status(statusCode).json(apiResponse);
}
