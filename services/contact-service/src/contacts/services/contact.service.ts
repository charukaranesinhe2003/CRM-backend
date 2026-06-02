import { Injectable, NotFoundException, BadRequestException, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, IsNull, DataSource } from 'typeorm';
import { Contact } from '../entities/contact.entity';
import { ContactValue } from '../entities/contact-value.entity';
import { ContactField } from '../entities/contact-field.entity';
import { SocialIdentity } from '../entities/social-identity.entity';
import { ContactTag } from '../entities/contact-tag.entity';
import { Tag } from '../entities/tag.entity';
import { CreateContactDto } from '../dto/create-contact.dto';
import { UpdateContactDto } from '../dto/update-contact.dto';
import { ContactQueryDto } from '../dto/contact-query.dto';

@Injectable()
export class ContactService {
  constructor(
    @InjectRepository(Contact)
    private readonly contactRepository: Repository<Contact>,

    @InjectRepository(ContactValue)
    private readonly valueRepository: Repository<ContactValue>,

    @InjectRepository(ContactField)
    private readonly fieldRepository: Repository<ContactField>,

    @InjectRepository(SocialIdentity)
    private readonly identityRepository: Repository<SocialIdentity>,

    @InjectRepository(ContactTag)
    private readonly contactTagRepository: Repository<ContactTag>,

    @InjectRepository(Tag)
    private readonly tagRepository: Repository<Tag>,

    private readonly dataSource: DataSource,
  ) {}

  async findAll(query: ContactQueryDto): Promise<{
    data: any[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    const { page = 1, limit = 10, search, activeOnly, lifecycleStage, tagId, sortBy = 'createdAt', sortOrder = 'DESC' } = query;
    const qb = this.contactRepository
      .createQueryBuilder('contact')
      .leftJoinAndSelect('contact.values', 'values')
      .leftJoinAndSelect('values.field', 'field')
      .leftJoinAndSelect('contact.identities', 'identities')
      .leftJoinAndSelect('contact.tags', 'contactTags')
      .leftJoinAndSelect('contactTags.tag', 'tag')
      .where('contact.deletedAt IS NULL');

    if (activeOnly !== 'false') {
      qb.andWhere('contact.isActive = :active', { active: true });
    }

    if (search) {
      qb.andWhere(
        '(contact.firstName ILIKE :search OR contact.lastName ILIKE :search OR contact.email ILIKE :search)',
        { search: `%${search}%` },
      );
    }

    if (lifecycleStage) {
      qb.andWhere('contact.lifecycleStage = :stage', { stage: lifecycleStage });
    }

    if (tagId) {
      qb.andWhere('contactTags.tagId = :tagId', { tagId });
    }

    qb.orderBy(`contact.${sortBy}`, sortOrder);
    qb.skip((page - 1) * limit).take(limit);

    const [data, total] = await qb.getManyAndCount();

    return {
      data: data.map((c) => this.formatContact(c)),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async findOne(id: string): Promise<any> {
    const contact = await this.getContactEntity(id);
    return this.formatContact(contact);
  }

  async create(createDto: CreateContactDto): Promise<any> {
    if (createDto.email) {
      const existing = await this.contactRepository.findOne({
        where: { email: createDto.email, deletedAt: IsNull() },
      });
      if (existing) {
        throw new ConflictException(`Contact with email ${createDto.email} already exists`);
      }
    }

    await this.validateRequiredFields(createDto.customFields || {});

    const contact = this.contactRepository.create({
      email: createDto.email,
      firstName: createDto.firstName,
      lastName: createDto.lastName,
      phone: createDto.phone,
      lifecycleStage: createDto.lifecycleStage || 'LEAD',
      notes: createDto.notes,
      profileImage: createDto.profileImage,
    });

    const saved = await this.contactRepository.save(contact);

    if (createDto.customFields) {
      await this.saveCustomFields(saved.id, createDto.customFields);
    }

    return this.findOne(saved.id);
  }

  async update(id: string, updateDto: UpdateContactDto): Promise<any> {
    const contact = await this.getContactEntity(id);

    if (updateDto.customFields) {
      await this.validateRequiredFields(updateDto.customFields);
    }

    if (updateDto.email !== undefined && updateDto.email !== contact.email) {
      const dup = await this.contactRepository.findOne({
        where: { email: updateDto.email, deletedAt: IsNull() },
      });
      if (dup && dup.id !== id) {
        throw new ConflictException(`Email ${updateDto.email} is already in use`);
      }
    }

    if (updateDto.email !== undefined) contact.email = updateDto.email;
    if (updateDto.firstName !== undefined) contact.firstName = updateDto.firstName;
    if (updateDto.lastName !== undefined) contact.lastName = updateDto.lastName;
    if (updateDto.phone !== undefined) contact.phone = updateDto.phone;
    if (updateDto.lifecycleStage !== undefined) contact.lifecycleStage = updateDto.lifecycleStage;
    if (updateDto.notes !== undefined) contact.notes = updateDto.notes;
    if (updateDto.profileImage !== undefined) contact.profileImage = updateDto.profileImage;
    if (updateDto.isActive !== undefined) contact.isActive = updateDto.isActive;

    await this.contactRepository.save(contact);

    if (updateDto.customFields) {
      await this.saveCustomFields(id, updateDto.customFields);
    }

    return this.findOne(id);
  }

  async remove(id: string): Promise<void> {
    const contact = await this.getContactEntity(id);
    contact.deletedAt = new Date();
    await this.contactRepository.save(contact);
  }

  async hardDelete(id: string): Promise<void> {
    const contact = await this.getContactEntity(id);
    await this.contactRepository.remove(contact);
  }

  async restore(id: string): Promise<any> {
    const contact = await this.contactRepository.findOne({
      where: { id },
      relations: ['values', 'values.field', 'identities', 'tags', 'tags.tag'],
    });

    if (!contact) {
      throw new NotFoundException(`Contact with ID ${id} not found`);
    }

    contact.deletedAt = null;
    await this.contactRepository.save(contact);
    return this.formatContact(contact);
  }

  // --- Identity Resolution ---

  async resolveOrCreateContact(
    platform: string,
    platformUserId: string,
    name?: string,
    profilePicUrl?: string,
    platformUsername?: string,
  ): Promise<any> {
    const existing = await this.identityRepository.findOne({
      where: { platform, platformUserId },
      relations: ['contact', 'contact.values', 'contact.values.field', 'contact.identities', 'contact.tags', 'contact.tags.tag'],
    });

    if (existing) {
      if (profilePicUrl && profilePicUrl !== existing.profilePicUrl) {
        existing.profilePicUrl = profilePicUrl;
        await this.identityRepository.save(existing);
      }
      if (platformUsername && platformUsername !== existing.platformUsername) {
        existing.platformUsername = platformUsername;
        await this.identityRepository.save(existing);
      }
      return this.formatContact(existing.contact);
    }

    const contact = this.contactRepository.create({
      firstName: name ?? 'Unknown',
      lifecycleStage: 'LEAD',
    });
    const saved = await this.contactRepository.save(contact);

    await this.identityRepository.save(
      this.identityRepository.create({
        platform,
        platformUserId,
        profilePicUrl,
        platformUsername,
        contactId: saved.id,
      }),
    );

    return this.findOne(saved.id);
  }

  async addIdentity(
    contactId: string,
    platform: string,
    platformUserId: string,
    profilePicUrl?: string,
    platformUsername?: string,
  ): Promise<any> {
    await this.getContactEntity(contactId);

    const existing = await this.identityRepository.findOne({
      where: { platform, platformUserId },
    });
    if (existing) {
      throw new ConflictException(
        `Identity ${platform}:${platformUserId} is already linked to contact ${existing.contactId}`,
      );
    }

    await this.identityRepository.save(
      this.identityRepository.create({ platform, platformUserId, profilePicUrl, platformUsername, contactId }),
    );

    return this.findOne(contactId);
  }

  async removeIdentity(contactId: string, identityId: string): Promise<void> {
    const identity = await this.identityRepository.findOne({
      where: { id: identityId, contactId },
    });
    if (!identity) {
      throw new NotFoundException(`Identity ${identityId} not found on contact ${contactId}`);
    }
    await this.identityRepository.remove(identity);
  }

  // --- Merge Contacts ---

  async mergeContacts(primaryId: string, secondaryId: string): Promise<any> {
    if (primaryId === secondaryId) {
      throw new BadRequestException('Cannot merge a contact with itself');
    }

    const primary = await this.getContactEntity(primaryId);
    const secondary = await this.getContactEntity(secondaryId);

    return this.dataSource.transaction(async (manager) => {
      if (!primary.email && secondary.email) primary.email = secondary.email;
      if (!primary.phone && secondary.phone) primary.phone = secondary.phone;
      if (!primary.firstName || primary.firstName === 'Unknown') {
        primary.firstName = secondary.firstName;
      }
      if (!primary.lastName) primary.lastName = secondary.lastName;
      if (!primary.notes && secondary.notes) primary.notes = secondary.notes;
      if (!primary.profileImage && secondary.profileImage) primary.profileImage = secondary.profileImage;

      await manager.save(Contact, primary);

      await manager
        .createQueryBuilder()
        .update(SocialIdentity)
        .set({ contactId: primaryId })
        .where('contactId = :secondaryId', { secondaryId })
        .execute();

      await manager
        .createQueryBuilder()
        .update(ContactValue)
        .set({ contactId: primaryId })
        .where('contactId = :secondaryId', { secondaryId })
        .execute();

      const secondaryTags = await manager.find(ContactTag, { where: { contactId: secondaryId } });
      for (const st of secondaryTags) {
        const exists = await manager.findOne(ContactTag, {
          where: { contactId: primaryId, tagId: st.tagId },
        });
        if (!exists) {
          await manager.save(ContactTag, manager.create(ContactTag, { contactId: primaryId, tagId: st.tagId }));
        }
      }
      await manager.delete(ContactTag, { contactId: secondaryId });

      await manager.remove(Contact, secondary);

      return this.findOne(primaryId);
    });
  }

  // --- Tag operations ---

  async addTag(contactId: string, tagId: string): Promise<void> {
    await this.getContactEntity(contactId);
    const tag = await this.tagRepository.findOne({ where: { id: tagId } });
    if (!tag) throw new NotFoundException(`Tag with ID ${tagId} not found`);

    const exists = await this.contactTagRepository.findOne({ where: { contactId, tagId } });
    if (exists) return;

    await this.contactTagRepository.save(
      this.contactTagRepository.create({ contactId, tagId }),
    );
  }

  async removeTag(contactId: string, tagId: string): Promise<void> {
    const ct = await this.contactTagRepository.findOne({ where: { contactId, tagId } });
    if (ct) {
      await this.contactTagRepository.remove(ct);
    }
  }

  // --- CSV Export ---

  async exportToCSV(): Promise<string> {
    const contacts = await this.contactRepository.find({
      where: { deletedAt: IsNull() },
      relations: ['values', 'values.field'],
    });

    if (contacts.length === 0) {
      return 'No contacts to export';
    }

    const fieldKeys = new Set<string>();
    contacts.forEach((c) =>
      c.values?.forEach((v) => {
        if (v.field) fieldKeys.add(v.field.fieldKey);
      }),
    );

    const headers = ['ID', 'Email', 'First Name', 'Last Name', 'Phone', 'Lifecycle Stage', 'Active', 'Created At', ...Array.from(fieldKeys)];
    const escapeCsv = (val: string) => `"${String(val ?? '').replace(/"/g, '""')}"`;

    const rows = contacts.map((c) => {
      const base = [c.id, c.email, c.firstName, c.lastName, c.phone, c.lifecycleStage, c.isActive, c.createdAt.toISOString()];
      const custom = Array.from(fieldKeys).map((key) => {
        const v = c.values?.find((val) => val.field?.fieldKey === key);
        return v?.value ?? '';
      });
      return [...base, ...custom].map(escapeCsv).join(',');
    });

    return [headers.map(escapeCsv).join(','), ...rows].join('\n');
  }

  // --- Private helpers ---

  private async getContactEntity(id: string): Promise<Contact> {
    const contact = await this.contactRepository.findOne({
      where: { id, deletedAt: IsNull() },
      relations: ['values', 'values.field', 'identities', 'tags', 'tags.tag'],
    });
    if (!contact) {
      throw new NotFoundException(`Contact with ID ${id} not found`);
    }
    return contact;
  }

  private async saveCustomFields(contactId: string, customFields: Record<string, any>): Promise<void> {
    for (const [fieldKey, value] of Object.entries(customFields)) {
      const field = await this.fieldRepository.findOne({
        where: { fieldKey, active: true },
      });
      if (!field) continue;

      let contactValue = await this.valueRepository.findOne({
        where: { contactId, fieldId: field.id },
      });

      if (contactValue) {
        contactValue.value = this.serializeValue(value, field.type);
        await this.valueRepository.save(contactValue);
      } else {
        await this.valueRepository.save(
          this.valueRepository.create({
            contactId,
            fieldId: field.id,
            value: this.serializeValue(value, field.type),
          }),
        );
      }
    }
  }

  private async validateRequiredFields(customFields: Record<string, any>): Promise<void> {
    const requiredFields = await this.fieldRepository.find({
      where: { required: true, active: true },
    });

    for (const field of requiredFields) {
      const value = customFields[field.fieldKey];
      if (value === undefined || value === null || value === '') {
        throw new BadRequestException(`Field '${field.label}' is required`);
      }
    }
  }

  private serializeValue(value: any, type: string): string {
    if (value === null || value === undefined) return '';
    if (type === 'checkbox' && Array.isArray(value)) return JSON.stringify(value);
    return String(value);
  }

  private formatContact(contact: Contact): any {
    const customFields: Record<string, any> = {};

    if (contact.values) {
      for (const v of contact.values) {
        if (!v.field) continue;
        const { fieldKey, type } = v.field;
        if (type === 'checkbox') {
          try { customFields[fieldKey] = JSON.parse(v.value); } catch { customFields[fieldKey] = []; }
        } else if (type === 'number') {
          customFields[fieldKey] = parseFloat(v.value) || 0;
        } else {
          customFields[fieldKey] = v.value;
        }
      }
    }

    return {
      id: contact.id,
      email: contact.email,
      firstName: contact.firstName,
      lastName: contact.lastName,
      phone: contact.phone,
      lifecycleStage: contact.lifecycleStage,
      notes: contact.notes,
      profileImage: contact.profileImage,
      isActive: contact.isActive,
      createdAt: contact.createdAt,
      updatedAt: contact.updatedAt,
      customFields,
      identities: contact.identities?.map((i) => ({
        id: i.id,
        platform: i.platform,
        platformUserId: i.platformUserId,
        platformUsername: i.platformUsername,
        profilePicUrl: i.profilePicUrl,
      })) ?? [],
      tags: contact.tags?.map((ct) => ({
        id: ct.tag?.id,
        name: ct.tag?.name,
        color: ct.tag?.color,
      })) ?? [],
    };
  }
}
