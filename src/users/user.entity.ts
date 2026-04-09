import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';
export type UserRole = 'STUDENT' | 'ADMIN';

@Entity()
export class User {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ unique: true })
  username!: string;

  @Column()
  password!: string;

  @Column({ type: 'varchar', default: 'STUDENT' })
  role: UserRole = 'STUDENT';

  @Column({ default: 1 })
  level: number = 1;

  @Column({ default: 0 })
  xp: number = 0;

  @Column({ default: 0 })
  rewardPoints: number = 0;

  @Column({ nullable: true })
  refreshToken?: string;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;
}
