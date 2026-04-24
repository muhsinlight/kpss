import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  CreateDateColumn,
  JoinColumn,
  OneToMany,
} from 'typeorm';
import { User } from '../../users/user.entity';
import { RoomMember } from './room-member.entity'; 
import { RoomMessage } from './room-message.entity';
export enum RoomCategory {
  GENEL_YETENEK = 'GENEL_YETENEK',
  GENEL_KULTUR = 'GENEL_KULTUR',
  EGITIM_BILIMLERI = 'EGITIM_BILIMLERI',
  SERBEST = 'SERBEST',
}
export enum VideoState {
  IDLE = 'IDLE',
  PLAYING = 'PLAYING',
  PAUSED = 'PAUSED',
}
@Entity()
export class StudyRoom {
  @PrimaryGeneratedColumn('uuid')
  id!: string;
  @Column()
  name!: string;
  @Column({ nullable: true })
  topic?: string;
  @Column({ type: 'varchar', default: RoomCategory.SERBEST })
  category: RoomCategory = RoomCategory.SERBEST;
  @Column({ default: 5 })
  maxMembers: number = 5;
  @Column({ default: true })
  isActive: boolean = true;
  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'createdById' })
  createdBy!: User;
  @Column()
  createdById!: string;
  @Column({ nullable: true })
  currentVideoUrl?: string;
  @Column({ nullable: true })
  currentVideoTitle?: string;
  @Column({ type: 'varchar', default: VideoState.IDLE })
  videoState: VideoState = VideoState.IDLE;
  @Column({ type: 'float', default: 0 })
  videoTimestamp: number = 0;
  @Column({ type: 'timestamp', nullable: true })
  videoUpdatedAt?: Date;
  @OneToMany(() => RoomMember, (member) => member.room, { cascade: true })
  members!: RoomMember[];
  @OneToMany(() => RoomMessage, (message) => message.room, { cascade: true })
  messages!: RoomMessage[];
  @CreateDateColumn()
  createdAt!: Date;
}