import { ArgumentsHost, Catch, ExceptionFilter, HttpStatus } from '@nestjs/common';
import { QueryFailedError, TypeORMError } from 'typeorm';
import { Response } from 'express';
import { DatabaseResponse } from '../responses/database-response';
import { ApiResponse } from '../responses/api-response';

@Catch(TypeORMError, QueryFailedError)
export class DatabaseExceptionFilter implements ExceptionFilter {
  catch(exception: any, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    
    const errorData = DatabaseResponse.handle(exception);

    const apiResponse = new ApiResponse()
      .error(errorData.message, errorData.status)
      .build();

    response.status(errorData.status).json(apiResponse);
  }
}
