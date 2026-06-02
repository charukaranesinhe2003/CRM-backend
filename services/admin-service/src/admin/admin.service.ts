import { Injectable, ConflictException, UnauthorizedException, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { Admin } from './admin.entity';

@Injectable()
export class AdminService {
  constructor(
    @InjectRepository(Admin)
    private adminRepo: Repository<Admin>,
    private jwtService: JwtService,
  ) {}

  async login(email: string, password: string) {
    const admin = await this.adminRepo.findOne({ where: { email, isActive: true } });
    if (!admin) throw new UnauthorizedException('Invalid credentials');

    const valid = await bcrypt.compare(password, admin.password);
    if (!valid) throw new UnauthorizedException('Invalid credentials');

    const payload = { sub: admin.id, email: admin.email, role: admin.role };
    const accessToken = this.jwtService.sign(payload);

    return {
      accessToken,
      admin: {
        id: admin.id,
        firstName: admin.firstName,
        lastName: admin.lastName,
        email: admin.email,
        role: admin.role,
      },
    };
  }

  async createAdmin(dto: { firstName: string; lastName: string; email: string; password: string; role?: string }) {
    const exists = await this.adminRepo.findOne({ where: { email: dto.email } });
    if (exists) throw new ConflictException('Email already in use');

    const hashed = await bcrypt.hash(dto.password, 10);
    const admin = this.adminRepo.create({
      firstName: dto.firstName,
      lastName: dto.lastName,
      email: dto.email,
      password: hashed,
      role: (dto.role as any) || 'admin',
    });
    const saved = await this.adminRepo.save(admin);
    const { password, ...result } = saved;
    return result;
  }

  async seed() {
    const existing = await this.adminRepo.findOne({ where: { email: 'superadmin@crm.com' } });
    if (existing) return { message: 'Already seeded' };

    await this.createAdmin({
      firstName: 'Super',
      lastName: 'Admin',
      email: 'superadmin@crm.com',
      password: 'SuperAdmin@123',
      role: 'super_admin',
    });
    return { message: 'Database seeded successfully' };
  }

  getSystemStatus() {
    return { status: 'Admin Service is running' };
  }
}
