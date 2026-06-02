import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Tag } from '../entities/tag.entity';

@Injectable()
export class TagService {
  constructor(
    @InjectRepository(Tag)
    private readonly tagRepository: Repository<Tag>,
  ) {}

  async findAll(): Promise<Tag[]> {
    return this.tagRepository.find({ order: { name: 'ASC' } });
  }

  async findOne(id: string): Promise<Tag> {
    const tag = await this.tagRepository.findOne({ where: { id } });
    if (!tag) throw new NotFoundException(`Tag with ID ${id} not found`);
    return tag;
  }

  async create(name: string, color?: string): Promise<Tag> {
    const existing = await this.tagRepository.findOne({ where: { name } });
    if (existing) throw new ConflictException(`Tag '${name}' already exists`);

    return this.tagRepository.save(this.tagRepository.create({ name, color }));
  }

  async update(id: string, name?: string, color?: string): Promise<Tag> {
    const tag = await this.findOne(id);

    if (name && name !== tag.name) {
      const dup = await this.tagRepository.findOne({ where: { name } });
      if (dup) throw new ConflictException(`Tag '${name}' already exists`);
      tag.name = name;
    }
    if (color !== undefined) tag.color = color;

    return this.tagRepository.save(tag);
  }

  async remove(id: string): Promise<void> {
    const tag = await this.findOne(id);
    await this.tagRepository.remove(tag);
  }
}
