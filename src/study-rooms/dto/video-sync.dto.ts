import { IsString, IsEnum, IsNumber, IsOptional } from 'class-validator';
import { VideoState } from '../entities/study-room.entity';
export class VideoSyncDto {
  @IsString()
  roomId!: string;
  @IsEnum(VideoState)
  state!: VideoState;
  @IsNumber()
  timestamp!: number;
}
export class VideoChangeDto {
  @IsString()
  roomId!: string;
  @IsString()
  videoUrl!: string;
  @IsOptional()
  @IsString()
  videoTitle?: string;
}
