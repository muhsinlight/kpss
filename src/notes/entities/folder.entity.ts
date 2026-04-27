import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, OneToMany, CreateDateColumn } from 'typeorm';
import { User } from '../../users/user.entity';
import { UserNote } from './user-note.entity';

@Entity()
export class NoteFolder {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column()
  name!: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  user!: User;

  @ManyToOne(() => NoteFolder, (folder) => folder.children, { nullable: true, onDelete: 'CASCADE' })
  parent!: NoteFolder;

  @OneToMany(() => NoteFolder, (folder) => folder.parent)
  children!: NoteFolder[];

  @OneToMany(() => UserNote, (note) => note.folder)
  notes!: UserNote[];

  @CreateDateColumn()
  createdAt!: Date;
}
