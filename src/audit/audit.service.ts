import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AuditLog } from './audit-log.entity';
@Injectable()
export class AuditService {
  constructor(
    @InjectRepository(AuditLog)
    private readonly auditRepository: Repository<AuditLog>,
  ) {}
  async logAction(action: string, userId?: string, details?: Record<string, any>): Promise<AuditLog> {
    const auditLog = this.auditRepository.create({
      action,
      userId,
      details,
    });
    return this.auditRepository.save(auditLog);
  }
}