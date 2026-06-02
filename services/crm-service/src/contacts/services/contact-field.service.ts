import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ContactField } from '../entities/contact-field.entity';
import { CreateContactFieldDto } from '../dto/create-contact-field.dto';
import { UpdateContactFieldDto } from '../dto/update-contact-field.dto';

/**
 * ContactFieldService
 * 
 * Handles all business logic for managing dynamic form fields.
 * 
 * Learning Note - Service Layer:
 * Services contain business logic and database operations.
 * Controllers handle HTTP requests, Services handle the actual work.
 * This separation makes code:
 * - Testable (can test logic without HTTP)
 * - Reusable (other services can use this)
 * - Maintainable (logic in one place)
 */

@Injectable()
export class ContactFieldService {
  constructor(
    @InjectRepository(ContactField)
    private readonly fieldRepository: Repository<ContactField>,
  ) {}

  /**
   * Get all fields, optionally filter by active status
   */
  async findAll(activeOnly: boolean = false): Promise<ContactField[]> {
    const query = this.fieldRepository.createQueryBuilder('field');
    
    if (activeOnly) {
      query.where('field.active = :active', { active: true });
    }
    
    return query.orderBy('field.sortOrder', 'ASC').getMany();
  }

  /**
   * Get a single field by ID
   */
  async findOne(id: string): Promise<ContactField> {
    const field = await this.fieldRepository.findOne({ where: { id } });
    
    if (!field) {
      throw new NotFoundException(`Field with ID ${id} not found`);
    }
    
    return field;
  }

  /**
   * Create a new field
   * 
   * Learning Note - Validation:
   * We check if fieldKey already exists to prevent duplicates.
   * This is important because fieldKey is used as a unique identifier.
   */
  async create(createDto: CreateContactFieldDto): Promise<ContactField> {
    // Check if fieldKey already exists
    const existing = await this.fieldRepository.findOne({
      where: { fieldKey: createDto.fieldKey },
    });
    
    if (existing) {
      throw new ConflictException(
        `Field with key '${createDto.fieldKey}' already exists`,
      );
    }

    // If sortOrder not provided, set it to the highest + 1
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

  /**
   * Update an existing field
   */
  async update(id: string, updateDto: UpdateContactFieldDto): Promise<ContactField> {
    const field = await this.findOne(id);
    
    // Merge updates into existing field
    Object.assign(field, updateDto);
    
    return this.fieldRepository.save(field);
  }

  /**
   * Delete a field
   * 
   * Learning Note - Cascade Delete:
   * When we delete a field, all ContactValue records linked to it
   * are automatically deleted (because of onDelete: 'CASCADE' in entity).
   */
  async remove(id: string): Promise<void> {
    const field = await this.findOne(id);
    await this.fieldRepository.remove(field);
  }

  /**
   * Reorder fields
   * 
   * Learning Note - Bulk Update:
   * This updates multiple records in one transaction.
   * Useful for drag-and-drop reordering in the UI.
   */
  async reorder(fieldIds: string[]): Promise<ContactField[]> {
    const fields = await this.fieldRepository.findByIds(fieldIds);
    
    // Update sortOrder based on array position
    fieldIds.forEach((id, index) => {
      const field = fields.find((f) => f.id === id);
      if (field) {
        field.sortOrder = index;
      }
    });
    
    return this.fieldRepository.save(fields);
  }

  /**
   * Toggle field active status
   */
  async toggleActive(id: string): Promise<ContactField> {
    const field = await this.findOne(id);
    field.active = !field.active;
    return this.fieldRepository.save(field);
  }
}
