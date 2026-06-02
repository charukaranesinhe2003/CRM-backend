import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AuditLog } from '../entities/audit-log.entity';

@Injectable()
export class AuditInterceptor implements NestInterceptor {
  constructor(
    @InjectRepository(AuditLog)
    private readonly auditLogRepository: Repository<AuditLog>,
  ) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest();
    const method = request.method;
    
    // Only log mutations (POST, PUT, PATCH, DELETE)
    const isMutation = ['POST', 'PUT', 'PATCH', 'DELETE'].includes(method);
    
    return next.handle().pipe(
      tap(() => {
        if (isMutation) {
          const userId = request.user?.id || request.user?.sub || 'anonymous';
          const ipAddress = request.ip || request.connection?.remoteAddress || 'unknown';
          
          let action = `${method} ${request.route?.path || request.path}`;
          let target = `Body size: ${JSON.stringify(request.body).length} bytes`;

          // Asynchronously write to DB so it doesn't block the response
          this.auditLogRepository.save({
            userId,
            ipAddress,
            action,
            target,
            metadata: { body: request.body, params: request.params, query: request.query }
          }).catch(err => {
            console.error('Failed to save audit log:', err);
          });
        }
      }),
    );
  }
}
