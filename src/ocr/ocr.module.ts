import { Module } from '@nestjs/common';
import { OcrService } from './ocr.service';
import { ChatModule } from '../chat/chat.module';

@Module({
  imports: [ChatModule],
  providers: [OcrService],
  exports: [OcrService],
})
export class OcrModule {}
