import { Controller, Get } from '@nestjs/common';
import { AppService } from './app.service';
import { ApiResponse } from './common/responses/api-response';

@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get()
  getHello() {
    return new ApiResponse()
      .setData({ message: this.appService.getHello() })
      .success('KPSS çalışma asistanı aktif')
      .build();
  }
}
