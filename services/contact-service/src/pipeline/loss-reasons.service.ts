import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class LossReasonsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll() {
    return this.prisma.lossReason.findMany({
      where: { isActive: true },
      orderBy: { name: 'asc' },
    });
  }

  async create(data: { name: string }) {
    const existing = await this.prisma.lossReason.findUnique({ where: { name: data.name } });
    if (existing) {
      throw new ConflictException('A loss reason with this name already exists.');
    }

    return this.prisma.lossReason.create({
      data: {
        name: data.name,
        isActive: true,
      },
    });
  }

  async deactivate(id: string) {
    const reason = await this.prisma.lossReason.findUnique({ where: { id } });
    if (!reason) throw new NotFoundException('Loss reason not found');

    // We deactivate instead of delete to preserve historical deal data
    return this.prisma.lossReason.update({
      where: { id },
      data: { isActive: false },
    });
  }
}
