import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, CreateDateColumn, UpdateDateColumn, Index } from 'typeorm';
import { User } from '../../users/user.entity';
import { NoteFolder } from './folder.entity';

@Entity()
export class UserNote {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column()
  title!: string;

  @Column({ type: 'text' })
  content!: string;

  @Column({ type: 'enum', enum: ['text', 'voice'], default: 'text' })
  noteType!: 'text' | 'voice';

  @Column({ nullable: true })
  audioUrl!: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  user!: User;

  @ManyToOne(() => NoteFolder, (folder) => folder.notes, { nullable: true, onDelete: 'SET NULL' })
  folder!: NoteFolder;

  @Index({ unique: true })
  @Column({ nullable: true })
  shareCode!: string;

  @Column({ default: false })
  isShared!: boolean;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;
}
