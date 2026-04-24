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
export enum MemberRole {
  OWNER = 'OWNER',
  MEMBER = 'MEMBER',
}
@Entity()
export class RoomMember {
  @PrimaryGeneratedColumn('uuid')
  id!: string;
  @ManyToOne(() => StudyRoom, (room) => room.members, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'roomId' })
  room!: StudyRoom;
  @Column()
  roomId!: string;
  @ManyToOne(() => User, { eager: true, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user!: User;
  @Column()
  userId!: string;
  @Column({ type: 'varchar', default: MemberRole.MEMBER })
  role: MemberRole = MemberRole.MEMBER;
  @Column({ default: false })
  isOnline: boolean = false;
  @CreateDateColumn()
  joinedAt!: Date;
}