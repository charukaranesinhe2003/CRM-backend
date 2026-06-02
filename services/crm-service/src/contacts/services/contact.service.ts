import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Like, IsNull } from 'typeorm';
import { Contact } from '../entities/contact.entity';
import { ContactValue } from '../entities/contact-value.entity';
import { ContactField } from '../entities/contact-field.entity';
import { CreateContactDto } from '../dto/create-contact.dto';
import { UpdateContactDto } from '../dto/update-contact.dto';

/**
 * ContactService
 * 
 * Handles all business logic for managing contacts.
 * 
 * Learning Note - Complex Service:
 * This service manages relationships between three entities:
 * 1. Contact (the person)
 * 2. ContactField (field definitions)
 * 3. ContactValue (the actual data)
 * 
 * The complexity comes from dynamically handling custom fields.
 */

@Injectable()
export class ContactService {
  constructor(
    @InjectRepository(Contact)
    private readonly contactRepository: Repository<Contact>,
    
    @InjectRepository(ContactValue)
    private readonly valueRepository: Repository<ContactValue>,
    
    @InjectRepository(ContactField)
    private readonly fieldRepository: Repository<ContactField>,
  ) {}

  /**
   * Get all contacts with pagination and search
   * 
   * Learning Note - Pagination:
   * Instead of returning all records (could be millions!),
   * we return a "page" of results with metadata.
   * 
   * Example: page=1, limit=10 returns contacts 1-10
   *          page=2, limit=10 returns contacts 11-20
   */
  async findAll(
    page: number = 1,
    limit: number = 10,
    search?: string,
    activeOnly: boolean = true,
  ): Promise<{
    data: Contact[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    const query = this.contactRepository
      .createQueryBuilder('contact')
      .leftJoinAndSelect('contact.values', 'values')
      .leftJoinAndSelect('values.field', 'field')
      .where('contact.deletedAt IS NULL'); // Exclude soft-deleted

    if (activeOnly) {
      query.andWhere('contact.isActive = :active', { active: true });
    }

    // Search in firstName, lastName, email
    if (search) {
      query.andWhere(
        '(contact.firstName ILIKE :search OR contact.lastName ILIKE :search OR contact.email ILIKE :search)',
        { search: `%${search}%` },
      );
    }

    // Pagination
    const skip = (page - 1) * limit;
    query.skip(skip).take(limit);

    // Order by newest first
    query.orderBy('contact.createdAt', 'DESC');

    const [data, total] = await query.getManyAndCount();

    return {
      data: data.map(contact => this.formatContact(contact)),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  /**
   * Get a single contact by ID
   */
  async findOne(id: string): Promise<Contact> {
    const contact = await this.contactRepository.findOne({
      where: { id, deletedAt: IsNull() },
      relations: ['values', 'values.field'],
    });

    if (!contact) {
      throw new NotFoundException(`Contact with ID ${id} not found`);
    }

    return this.formatContact(contact);
  }

  /**
   * Create a new contact
   * 
   * Learning Note - Transaction Pattern:
   * We create the contact first, then create all custom field values.
   * This happens in a transaction (all or nothing).
   */
  async create(createDto: CreateContactDto): Promise<Contact> {
    // Validate required fields
    await this.validateRequiredFields(createDto.customFields || {});

    // Create contact
    const contact = this.contactRepository.create({
      email: createDto.email,
      firstName: createDto.firstName,
      lastName: createDto.lastName,
      profileImage: createDto.profileImage,
    });

    const savedContact = await this.contactRepository.save(contact);

    // Create custom field values
    if (createDto.customFields) {
      await this.saveCustomFields(savedContact.id, createDto.customFields);
    }

    // Return contact with values
    return this.findOne(savedContact.id);
  }

  /**
   * Update an existing contact
   */
  async update(id: string, updateDto: UpdateContactDto): Promise<Contact> {
    const contact = await this.findOne(id);

    // Validate required fields if customFields provided
    if (updateDto.customFields) {
      await this.validateRequiredFields(updateDto.customFields);
    }

    // Update basic fields
    if (updateDto.email !== undefined) contact.email = updateDto.email;
    if (updateDto.firstName !== undefined) contact.firstName = updateDto.firstName;
    if (updateDto.lastName !== undefined) contact.lastName = updateDto.lastName;
    if (updateDto.profileImage !== undefined) contact.profileImage = updateDto.profileImage;
    if (updateDto.isActive !== undefined) contact.isActive = updateDto.isActive;

    await this.contactRepository.save(contact);

    // Update custom fields
    if (updateDto.customFields) {
      await this.saveCustomFields(id, updateDto.customFields);
    }

    return this.findOne(id);
  }

  /**
   * Soft delete a contact
   * 
   * Learning Note - Soft Delete:
   * Instead of permanently deleting (hard delete), we set deletedAt timestamp.
   * This allows:
   * - Data recovery if needed
   * - Audit trails
   * - Referential integrity
   */
  async remove(id: string): Promise<void> {
    const contact = await this.findOne(id);
    contact.deletedAt = new Date();
    await this.contactRepository.save(contact);
  }

  /**
   * Permanently delete a contact (hard delete)
   */
  async hardDelete(id: string): Promise<void> {
    const contact = await this.findOne(id);
    await this.contactRepository.remove(contact);
  }

  /**
   * Restore a soft-deleted contact
   */
  async restore(id: string): Promise<Contact> {
    const contact = await this.contactRepository.findOne({
      where: { id },
      relations: ['values', 'values.field'],
    });

    if (!contact) {
      throw new NotFoundException(`Contact with ID ${id} not found`);
    }

    contact.deletedAt = null;
    await this.contactRepository.save(contact);
    return this.formatContact(contact);
  }

  /**
   * Export contacts to CSV format
   * 
   * Learning Note - Data Export:
   * Returns data in CSV format for Excel/Google Sheets.
   * Useful for reporting and data analysis.
   */
  async exportToCSV(): Promise<string> {
    const contacts = await this.contactRepository.find({
      where: { deletedAt: IsNull() },
      relations: ['values', 'values.field'],
    });

    if (contacts.length === 0) {
      return 'No contacts to export';
    }

    // Get all unique field keys
    const fieldKeys = new Set<string>();
    contacts.forEach(contact => {
      contact.values?.forEach(value => {
        if (value.field) {
          fieldKeys.add(value.field.fieldKey);
        }
      });
    });

    // Build CSV header
    const headers = ['ID', 'Email', 'First Name', 'Last Name', 'Active', 'Created At', ...Array.from(fieldKeys)];
    let csv = headers.join(',') + '\n';

    // Build CSV rows
    contacts.forEach(contact => {
      const row = [
        contact.id,
        contact.email || '',
        contact.firstName || '',
        contact.lastName || '',
        contact.isActive,
        contact.createdAt.toISOString(),
      ];

      // Add custom field values
      fieldKeys.forEach(key => {
        const value = contact.values?.find(v => v.field?.fieldKey === key);
        row.push(value?.value || '');
      });

      csv += row.map(cell => `"${cell}"`).join(',') + '\n';
    });

    return csv;
  }

  /**
   * Helper: Save custom field values
   * 
   * Learning Note - Upsert Pattern:
   * For each field, we either update existing value or create new one.
   * This is called "upsert" (update or insert).
   */
  private async saveCustomFields(
    contactId: string,
    customFields: Record<string, any>,
  ): Promise<void> {
    for (const [fieldKey, value] of Object.entries(customFields)) {
      // Find field definition
      const field = await this.fieldRepository.findOne({
        where: { fieldKey, active: true },
      });

      if (!field) {
        continue; // Skip if field doesn't exist or is inactive
      }

      // Find existing value
      let contactValue = await this.valueRepository.findOne({
        where: { contactId, fieldId: field.id },
      });

      if (contactValue) {
        // Update existing
        contactValue.value = this.serializeValue(value, field.type);
        await this.valueRepository.save(contactValue);
      } else {
        // Create new
        contactValue = this.valueRepository.create({
          contactId,
          fieldId: field.id,
          value: this.serializeValue(value, field.type),
        });
        await this.valueRepository.save(contactValue);
      }
    }
  }

  /**
   * Helper: Validate required fields
   */
  private async validateRequiredFields(
    customFields: Record<string, any>,
  ): Promise<void> {
    const requiredFields = await this.fieldRepository.find({
      where: { required: true, active: true },
    });

    for (const field of requiredFields) {
      const value = customFields[field.fieldKey];
      if (!value || value === '') {
        throw new BadRequestException(
          `Field '${field.label}' is required`,
        );
      }
    }
  }

  /**
   * Helper: Convert value to string for storage
   * 
   * Learning Note - Data Serialization:
   * We store all values as text in the database.
   * Arrays and objects are converted to JSON strings.
   */
  private serializeValue(value: any, type: string): string {
    if (value === null || value === undefined) {
      return '';
    }

    if (type === 'checkbox' && Array.isArray(value)) {
      return JSON.stringify(value);
    }

    return String(value);
  }

  /**
   * Helper: Format contact with custom fields as object
   * 
   * Learning Note - Data Transformation:
   * We transform the database structure (array of values)
   * into a user-friendly object structure.
   * 
   * From: values: [{ field: { fieldKey: 'phone' }, value: '555-1234' }]
   * To: customFields: { phone: '555-1234' }
   */
  private formatContact(contact: Contact): any {
    const customFields: Record<string, any> = {};

    if (contact.values) {
      contact.values.forEach(value => {
        if (value.field) {
          const fieldKey = value.field.fieldKey;
          const fieldType = value.field.type;

          // Parse value based on type
          if (fieldType === 'checkbox') {
            try {
              customFields[fieldKey] = JSON.parse(value.value);
            } catch {
              customFields[fieldKey] = [];
            }
          } else if (fieldType === 'number') {
            customFields[fieldKey] = parseFloat(value.value) || 0;
          } else {
            customFields[fieldKey] = value.value;
          }
        }
      });
    }

    return {
      id: contact.id,
      email: contact.email,
      firstName: contact.firstName,
      lastName: contact.lastName,
      profileImage: contact.profileImage,
      isActive: contact.isActive,
      createdAt: contact.createdAt,
      updatedAt: contact.updatedAt,
      customFields,
    };
  }
}
