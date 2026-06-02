import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { ContactField } from '../entities/contact-field.entity';
import { CreateContactFieldDto } from '../dto/create-contact-field.dto';
import { UpdateContactFieldDto } from '../dto/update-contact-field.dto';

@Injectable()
export class ContactFieldService {
  constructor(
    @InjectRepository(ContactField)
    private readonly fieldRepository: Repository<ContactField>,
  ) {}

  async findAll(activeOnly: boolean = false): Promise<ContactField[]> {
    const query = this.fieldRepository.createQueryBuilder('field');

    if (activeOnly) {
      query.where('field.active = :active', { active: true });
    }

    return query.orderBy('field.sortOrder', 'ASC').getMany();
  }

  async findOne(id: string): Promise<ContactField> {
    const field = await this.fieldRepository.findOne({ where: { id } });

    if (!field) {
      throw new NotFoundException(`Field with ID ${id} not found`);
    }

    return field;
  }

  async create(createDto: CreateContactFieldDto): Promise<ContactField> {
    const existing = await this.fieldRepository.findOne({
      where: { fieldKey: createDto.fieldKey },
    });

    if (existing) {
      throw new ConflictException(
        `Field with key '${createDto.fieldKey}' already exists`,
      );
    }

    if (createDto.sortOrder === undefined) {
      const maxOrder = await this.fieldRepository
        .createQueryBuilder('field')
        .select('MAX(field.sortOrder)', 'max')
        .getRawOne();

      createDto.sortOrder = (maxOrder?.max || 0) + 1;
    }

    const field = this.fieldRepository.create(createDto);
    return this.fieldRepository.save(field);
  }

  async update(id: string, updateDto: UpdateContactFieldDto): Promise<ContactField> {
    const field = await this.findOne(id);
    Object.assign(field, updateDto);
    return this.fieldRepository.save(field);
  }

  async remove(id: string): Promise<void> {
    const field = await this.findOne(id);
    await this.fieldRepository.remove(field);
  }

  async reorder(fieldIds: string[]): Promise<ContactField[]> {
    const fields = await this.fieldRepository.find({
      where: { id: In(fieldIds) },
    });

    fieldIds.forEach((id, index) => {
      const field = fields.find((f) => f.id === id);
      if (field) {
        field.sortOrder = index;
      }
    });

    return this.fieldRepository.save(fields);
  }

  async toggleActive(id: string): Promise<ContactField> {
    const field = await this.findOne(id);
    field.active = !field.active;
    return this.fieldRepository.save(field);
  }
}
