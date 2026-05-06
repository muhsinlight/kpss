import { IsString, IsOptional, IsEnum, MaxLength } from 'class-validator';
import { RoomCategory } from '../entities/study-room.entity';
export class CreateRoomDto {
  @IsString()
  @MaxLength(50)
  name!: string;
  @IsOptional()
  @IsString()
  @MaxLength(100)
  topic?: string;
  @IsOptional()
  @IsEnum(RoomCategory)
  category?: RoomCategory;
}
