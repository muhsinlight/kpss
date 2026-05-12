import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';
export enum UserRole {
  ADMIN = 'ADMIN',
  MEMBER = 'MEMBER',
  PARENT = 'PARENT',
}
@Entity()
export class User {
  @PrimaryGeneratedColumn('uuid')
  id!: string;
  @Column({ unique: true })
  username!: string;
  @Column({ unique: true, nullable: true })
  nickname?: string;
  @Column()
  password!: string;
  @Column({ type: 'varchar', default: UserRole.MEMBER })
  role: UserRole = UserRole.MEMBER;
  @Column({ unique: true, nullable: true })
  childCode?: string;
  @Column({ nullable: true })
  parentId?: string;
  @Column({ default: 1 })
  level: number = 1;
  @Column({ default: 0 })
  xp: number = 0;
  @Column({ default: 0 })
  rewardPoints: number = 0;
  @Column({ default: false })
  isPremium: boolean = false;

  @Column({ nullable: true })
  refreshToken?: string;
  @CreateDateColumn()
  createdAt!: Date;
  @UpdateDateColumn()
  updatedAt!: Date;
}
