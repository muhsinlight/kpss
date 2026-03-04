import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn } from 'typeorm';

@Entity('audit_logs')
export class AuditLog {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ nullable: true })
  userId!: string; // or number, based on how users are identified

  @Column()
  action!: string;

  @Column({ type: 'jsonb', nullable: true })
  details!: Record<string, any>;

  @CreateDateColumn()
  createdAt!: Date;
}
