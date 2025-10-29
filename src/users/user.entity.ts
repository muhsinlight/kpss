import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
export type UserRole = 'STUDENT' | 'ADMIN';

@Entity()
export class User {
  @PrimaryGeneratedColumn()
  id!: string;

  @Column({ unique: true })
  username: string;

  @Column()
  password: string;

  @Column()
  fullName: string;

  @Column({ type: 'varchar', default: 'STUDENT' })
  role: UserRole;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;

  constructor(username: string, password: string, fullName: string) {
    this.username = username;
    this.password = password;
    this.fullName = fullName;
    this.role = 'STUDENT';
  }
}
