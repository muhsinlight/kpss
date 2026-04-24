import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { StudyRoom } from './entities/study-room.entity';
import { RoomMember } from './entities/room-member.entity';
import { RoomMessage } from './entities/room-message.entity';
import { StudyRoomsService } from './study-rooms.service';
import { StudyRoomsController } from './study-rooms.controller';
import { StudyRoomsGateway } from './study-rooms.gateway';
import { AuthModule } from '../auth/auth.module';
@Module({
  imports: [
    TypeOrmModule.forFeature([StudyRoom, RoomMember, RoomMessage]),
    AuthModule,
  ],
  controllers: [StudyRoomsController],
  providers: [StudyRoomsService, StudyRoomsGateway],
  exports: [StudyRoomsService],
})
export class StudyRoomsModule {}