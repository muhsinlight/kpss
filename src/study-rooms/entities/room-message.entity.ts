import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  CreateDateColumn,
  JoinColumn,
} from 'typeorm';
import { User } from '../../users/user.entity';
import { StudyRoom } from './study-room.entity';
export enum MessageType {
  TEXT = 'TEXT',
  SYSTEM = 'SYSTEM',
  VIDEO_CHANGE = 'VIDEO_CHANGE',
}
@Entity()
export class RoomMessage {
  @PrimaryGeneratedColumn('uuid')
  id!: string;
  @ManyToOne(() => StudyRoom, (room) => room.messages, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'roomId' })
  room!: StudyRoom;
  @Column()
  roomId!: string;
  @ManyToOne(() => User, { eager: true, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'senderId' })
  sender!: User;
  @Column()
  senderId!: string;
  @Column({ type: 'text' })
  content!: string;
  @Column({ type: 'varchar', default: MessageType.TEXT })
  type: MessageType = MessageType.TEXT;
  @CreateDateColumn()
  createdAt!: Date;
}