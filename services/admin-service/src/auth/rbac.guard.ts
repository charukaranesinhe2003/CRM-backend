import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PERMISSIONS_KEY } from './require-permission.decorator';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Role } from '../entities/role.entity';

@Injectable()
export class RBACGuard implements CanActivate {
  constructor(
    private reflector: Reflector,
    @InjectRepository(Role)
    private roleRepository: Repository<Role>,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const requiredPermissions = this.reflector.getAllAndOverride<string[]>(PERMISSIONS_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    
    if (!requiredPermissions || requiredPermissions.length === 0) {
      return true; // No specific permissions required
    }
    
    const request = context.switchToHttp().getRequest();
    const user = request.user;
    
    if (!user) {
      throw new ForbiddenException('User is not authenticated');
    }
    
    // Super Admins automatically bypass
    if (user.role === 'Super Admin') {
      return true;
    }
    
    // Check if user has the required permissions via their role
    const userRole = await this.roleRepository.findOne({ 
      where: { name: user.role }, 
      relations: ['permissions'] 
    });
    
    if (!userRole) {
      throw new ForbiddenException('User role not found');
    }
    
    const rolePermissions = userRole.permissions.map(p => p.name);
    
    const hasPermission = requiredPermissions.every(rp => rolePermissions.includes(rp));
    
    if (!hasPermission) {
      throw new ForbiddenException(`Missing required permissions: ${requiredPermissions.join(', ')}`);
    }
    
    return true;
  }
}
