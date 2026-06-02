import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class PipelineStagesService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll() {
    return this.prisma.pipelineStage.findMany({
      orderBy: { order: 'asc' },
    });
  }

  async create(data: { name: string; color?: string; order: number; systemStatus?: string }) {
    return this.prisma.pipelineStage.create({
      data: {
        name: data.name,
        color: data.color || '#e2e8f0',
        order: data.order,
        systemStatus: data.systemStatus || 'OPEN',
      },
    });
  }

  async update(id: string, data: { name?: string; color?: string; order?: number; systemStatus?: string }) {
    const stage = await this.prisma.pipelineStage.findUnique({ where: { id } });
    if (!stage) throw new NotFoundException('Pipeline stage not found');

    return this.prisma.pipelineStage.update({
      where: { id },
      data,
    });
  }

  async remove(id: string) {
    // Check if deals exist in this stage before deleting
    const dealsCount = await this.prisma.deal.count({ where: { stageId: id } });
    if (dealsCount > 0) {
      throw new Error('Cannot delete a stage that contains active deals. Move the deals first.');
    }

    return this.prisma.pipelineStage.delete({
      where: { id },
    });
  }
}
