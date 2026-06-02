import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Like, In } from 'typeorm';
import { Contact } from '../entities/contact.entity';
import { Interaction } from '../entities/interaction.entity';
import { Deal } from '../entities/deal.entity';
import { PipelineStage } from '../entities/pipeline-stage.entity';
import { Tag } from '../entities/tag.entity';
import { Segment } from '../entities/segment.entity';
import { CustomField } from '../entities/custom-field.entity';
import { Settings } from '../entities/settings.entity';
import { CreateContactDto } from '../dto/create-contact.dto';
import { UpdateContactDto } from '../dto/update-contact.dto';

@Injectable()
export class CrmService {
  constructor(
    @InjectRepository(Contact)
    private contactRepository: Repository<Contact>,
    @InjectRepository(Interaction)
    private interactionRepository: Repository<Interaction>,
    @InjectRepository(Deal)
    private dealRepository: Repository<Deal>,
    @InjectRepository(PipelineStage)
    private pipelineStageRepository: Repository<PipelineStage>,
    @InjectRepository(Tag)
    private tagRepository: Repository<Tag>,
    @InjectRepository(Segment)
    private segmentRepository: Repository<Segment>,
    @InjectRepository(CustomField)
    private customFieldRepository: Repository<CustomField>,
    @InjectRepository(Settings)
    private settingsRepository: Repository<Settings>,
  ) {}

  // CONTACT MANAGEMENT
  async createContact(createContactDto: CreateContactDto): Promise<Contact> {
    const contact = this.contactRepository.create(createContactDto);
    
    // Handle tags if provided (either as tagIds or as string array)
    if (createContactDto.tagIds) {
      const tags = await this.tagRepository.findBy({ id: In(createContactDto.tagIds) });
      contact.tags = tags;
    } else if ((createContactDto as any).tags && Array.isArray((createContactDto as any).tags)) {
      // Handle tags sent as string array from frontend
      const tagNames = (createContactDto as any).tags;
      const tags = [];
      for (const tagName of tagNames) {
        let tag = await this.tagRepository.findOne({ where: { name: tagName } });
        if (!tag) {
          tag = this.tagRepository.create({ name: tagName });
          tag = await this.tagRepository.save(tag);
        }
        tags.push(tag);
      }
      contact.tags = tags;
    }
    
    return await this.contactRepository.save(contact);
  }

  async getAllContacts(page = 1, limit = 20, search?: string): Promise<{ contacts: Contact[], total: number }> {
    const where = search ? [
      { firstName: Like(`%${search}%`) },
      { lastName: Like(`%${search}%`) },
      { email: Like(`%${search}%`) },
      { company: Like(`%${search}%`) }
    ] : {};

    const [contacts, total] = await this.contactRepository.findAndCount({
      where,
      relations: ['tags', 'deals'],
      skip: (page - 1) * limit,
      take: limit,
      order: { createdAt: 'DESC' }
    });

    return { contacts, total };
  }

  async getContactById(id: string): Promise<Contact> {
    const contact = await this.contactRepository.findOne({
      where: { id },
      relations: ['tags', 'interactions', 'deals', 'segments', 'customFieldValues']
    });

    if (!contact) {
      throw new NotFoundException(`Contact with ID ${id} not found`);
    }

    return contact;
  }

  async updateContact(id: string, updateContactDto: UpdateContactDto): Promise<Contact> {
    const contact = await this.getContactById(id);
    
    // Handle tags if provided
    if (updateContactDto.tagIds) {
      const tags = await this.tagRepository.findBy({ id: In(updateContactDto.tagIds) });
      contact.tags = tags;
      delete updateContactDto.tagIds;
    }
    
    Object.assign(contact, updateContactDto);
    return await this.contactRepository.save(contact);
  }

  async deleteContact(id: string): Promise<void> {
    const contact = await this.getContactById(id);
    await this.contactRepository.remove(contact);
  }

  // INTERACTION MANAGEMENT
  async addInteraction(contactId: string, interactionData: Partial<Interaction>): Promise<Interaction> {
    const contact = await this.getContactById(contactId);
    const interaction = this.interactionRepository.create({
      ...interactionData,
      contact
    });
    return await this.interactionRepository.save(interaction);
  }

  async getContactInteractions(contactId: string): Promise<Interaction[]> {
    return await this.interactionRepository.find({
      where: { contact: { id: contactId } },
      order: { createdAt: 'DESC' }
    });
  }

  // DEAL MANAGEMENT
  async createDeal(contactId: string, dealData: Partial<Deal>): Promise<Deal> {
    const contact = await this.getContactById(contactId);
    const deal = this.dealRepository.create({
      ...dealData,
      contact
    });
    return await this.dealRepository.save(deal);
  }

  async getDealsByStage(stageId?: string): Promise<Deal[]> {
    const where = stageId ? { currentStage: { id: stageId } } : {};
    return await this.dealRepository.find({
      where,
      relations: ['contact', 'currentStage', 'tags'],
      order: { createdAt: 'DESC' }
    });
  }

  async updateDealStage(dealId: string, stageId: string): Promise<Deal> {
    const deal = await this.dealRepository.findOne({
      where: { id: dealId },
      relations: ['currentStage']
    });

    if (!deal) {
      throw new NotFoundException(`Deal with ID ${dealId} not found`);
    }

    const stage = await this.pipelineStageRepository.findOne({ where: { id: stageId } });
    if (!stage) {
      throw new NotFoundException(`Pipeline stage with ID ${stageId} not found`);
    }

    deal.currentStage = stage;
    return await this.dealRepository.save(deal);
  }

  // PIPELINE MANAGEMENT
  async getPipelineStages(): Promise<PipelineStage[]> {
    return await this.pipelineStageRepository.find({
      order: { order: 'ASC' }
    });
  }

  async createPipelineStage(stageData: Partial<PipelineStage>): Promise<PipelineStage> {
    const stage = this.pipelineStageRepository.create(stageData);
    return await this.pipelineStageRepository.save(stage);
  }

  // TAG MANAGEMENT
  async getAllTags(): Promise<Tag[]> {
    return await this.tagRepository.find({ order: { name: 'ASC' } });
  }

  async createTag(tagData: Partial<Tag>): Promise<Tag> {
    const tag = this.tagRepository.create(tagData);
    return await this.tagRepository.save(tag);
  }

  // SEGMENT MANAGEMENT
  async getAllSegments(): Promise<Segment[]> {
    return await this.segmentRepository.find({
      relations: ['contacts'],
      order: { name: 'ASC' }
    });
  }

  async createSegment(segmentData: Partial<Segment>): Promise<Segment> {
    const segment = this.segmentRepository.create(segmentData);
    const saved = await this.segmentRepository.save(segment);
    // auto-evaluate if dynamic
    if (saved.type === 'dynamic' && saved.conditions) {
      return await this.evaluateSegment(saved.id);
    }
    return saved;
  }

  async updateSegment(segmentId: string, segmentData: Partial<Segment>): Promise<Segment> {
    const segment = await this.segmentRepository.findOne({ where: { id: segmentId }, relations: ['contacts'] });
    if (!segment) throw new NotFoundException(`Segment ${segmentId} not found`);
    Object.assign(segment, segmentData);
    const saved = await this.segmentRepository.save(segment);
    if (saved.type === 'dynamic' && saved.conditions) {
      return await this.evaluateSegment(saved.id);
    }
    return saved;
  }

  async deleteSegment(segmentId: string): Promise<void> {
    const segment = await this.segmentRepository.findOne({ where: { id: segmentId } });
    if (!segment) throw new NotFoundException(`Segment ${segmentId} not found`);
    await this.segmentRepository.remove(segment);
  }

  async evaluateSegment(segmentId: string): Promise<Segment> {
    const segment = await this.segmentRepository.findOne({ where: { id: segmentId }, relations: ['contacts'] });
    if (!segment) throw new NotFoundException(`Segment ${segmentId} not found`);

    const conditions = Array.isArray(segment.conditions) ? segment.conditions : [];
    const allContacts = await this.contactRepository.find({ relations: ['tags', 'interactions'] });

    const matched = allContacts.filter(contact => {
      return conditions.every((cond: any) => this.evaluateCondition(contact, cond));
    });

    segment.contacts = matched;
    segment.contactCount = matched.length;
    return await this.segmentRepository.save(segment);
  }

  async previewSegment(conditions: any[]): Promise<{ count: number; contacts: any[] }> {
    const allContacts = await this.contactRepository.find({ relations: ['tags', 'interactions'] });
    const matched = allContacts.filter(contact =>
      conditions.every((cond: any) => this.evaluateCondition(contact, cond))
    );
    return {
      count: matched.length,
      contacts: matched.slice(0, 10).map(c => ({
        id: c.id,
        name: `${c.firstName} ${c.lastName}`,
        email: c.email,
        leadScore: c.leadScore,
        company: c.company
      }))
    };
  }

  private evaluateCondition(contact: any, cond: { field: string; operator: string; value: string }): boolean {
    const { field, operator, value } = cond;
    let contactValue: any;

    switch (field) {
      case 'leadScore':       contactValue = contact.leadScore || 0; break;
      case 'company':         contactValue = contact.company || ''; break;
      case 'source':          contactValue = contact.source || ''; break;
      case 'jobTitle':        contactValue = contact.jobTitle || ''; break;
      case 'isActive':        contactValue = contact.isActive; break;
      case 'tags':            contactValue = (contact.tags || []).map((t: any) => t.name).join(','); break;
      case 'interactionCount': contactValue = (contact.interactions || []).length; break;
      case 'email':           contactValue = contact.email || ''; break;
      default:                return true;
    }

    const numVal = parseFloat(value);
    switch (operator) {
      case 'equals':      return String(contactValue).toLowerCase() === value.toLowerCase();
      case 'notEquals':   return String(contactValue).toLowerCase() !== value.toLowerCase();
      case 'greaterThan': return parseFloat(contactValue) > numVal;
      case 'lessThan':    return parseFloat(contactValue) < numVal;
      case 'greaterThanOrEqual': return parseFloat(contactValue) >= numVal;
      case 'lessThanOrEqual':    return parseFloat(contactValue) <= numVal;
      case 'contains':    return String(contactValue).toLowerCase().includes(value.toLowerCase());
      case 'notContains': return !String(contactValue).toLowerCase().includes(value.toLowerCase());
      case 'isEmpty':     return !contactValue || String(contactValue).trim() === '';
      case 'isNotEmpty':  return !!contactValue && String(contactValue).trim() !== '';
      default:            return true;
    }
  }

  async updateSegmentContacts(segmentId: string, contactIds: string[]): Promise<Segment> {
    const segment = await this.segmentRepository.findOne({
      where: { id: segmentId },
      relations: ['contacts']
    });

    if (!segment) {
      throw new NotFoundException(`Segment with ID ${segmentId} not found`);
    }

    const contacts = await this.contactRepository.findBy({ id: In(contactIds) });
    segment.contacts = contacts;
    segment.contactCount = contacts.length;

    return await this.segmentRepository.save(segment);
  }

  // LEAD SCORING
  async calculateLeadScore(contactId: string): Promise<number> {
    const contact = await this.getContactById(contactId);
    const interactions = await this.getContactInteractions(contactId);
    
    let score = 0;
    
    // Base score for having interactions
    score += interactions.length * 5;
    
    // Recent interactions get more points
    const recentInteractions = interactions.filter(
      interaction => new Date(interaction.createdAt).getTime() > Date.now() - 30 * 24 * 60 * 60 * 1000
    );
    score += recentInteractions.length * 10;
    
    // High-value interactions
    const highValueInteractions = interactions.filter(
      interaction => ['email', 'phone', 'meeting'].includes(interaction.type)
    );
    score += highValueInteractions.length * 15;
    
    // Positive sentiment bonus (sentiment stored as 0-100)
    const positiveInteractions = interactions.filter(interaction => interaction.sentiment > 50);
    score += positiveInteractions.length * 8;
    
    // Update contact score
    contact.leadScore = score;
    await this.contactRepository.save(contact);
    
    return score;
  }

  // SEARCH AND FILTER
  async searchContacts(filters: {
    search?: string;
    tags?: string[];
    leadScoreMin?: number;
    leadScoreMax?: number;
    createdAfter?: Date;
    createdBefore?: Date;
  }): Promise<Contact[]> {
    const queryBuilder = this.contactRepository.createQueryBuilder('contact')
      .leftJoinAndSelect('contact.tags', 'tag')
      .leftJoinAndSelect('contact.deals', 'deal');

    if (filters.search) {
      queryBuilder.andWhere(
        '(contact.firstName ILIKE :search OR contact.lastName ILIKE :search OR contact.email ILIKE :search OR contact.company ILIKE :search)',
        { search: `%${filters.search}%` }
      );
    }

    if (filters.tags && filters.tags.length > 0) {
      queryBuilder.andWhere('tag.id IN (:...tags)', { tags: filters.tags });
    }

    if (filters.leadScoreMin !== undefined) {
      queryBuilder.andWhere('contact.leadScore >= :leadScoreMin', { leadScoreMin: filters.leadScoreMin });
    }

    if (filters.leadScoreMax !== undefined) {
      queryBuilder.andWhere('contact.leadScore <= :leadScoreMax', { leadScoreMax: filters.leadScoreMax });
    }

    if (filters.createdAfter) {
      queryBuilder.andWhere('contact.createdAt >= :createdAfter', { createdAfter: filters.createdAfter });
    }

    if (filters.createdBefore) {
      queryBuilder.andWhere('contact.createdAt <= :createdBefore', { createdBefore: filters.createdBefore });
    }

    return await queryBuilder.orderBy('contact.createdAt', 'DESC').getMany();
  }

  // IMPORT / EXPORT
  async exportContactsCsv(): Promise<string> {
    const { contacts } = await this.getAllContacts(1, 10000);
    const header = 'firstName,lastName,email,phone,company,jobTitle,source,leadScore,isActive,tags,createdAt';
    const rows = contacts.map(c => [
      c.firstName, c.lastName, c.email, c.phone || '',
      c.company || '', c.jobTitle || '', c.source || '',
      c.leadScore, c.isActive,
      (c.tags || []).map((t: any) => t.name).join(';'),
      c.createdAt
    ].map(v => `"${String(v ?? '').replace(/"/g, '""')}"`).join(','));
    return [header, ...rows].join('\n');
  }

  async importContactsCsv(csvText: string): Promise<{ imported: number; skipped: number; errors: string[] }> {
    const lines = csvText.trim().split('\n');
    const headers = lines[0].split(',').map(h => h.replace(/"/g, '').trim());
    let imported = 0, skipped = 0;
    const errors: string[] = [];

    for (let i = 1; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;
      // parse CSV respecting quoted fields
      const values = line.match(/(".*?"|[^,]+)(?=,|$)/g)?.map(v => v.replace(/^"|"$/g, '').replace(/""/g, '"')) || [];
      const row: any = {};
      headers.forEach((h, idx) => row[h] = values[idx] || '');

      if (!row.email || !row.firstName || !row.lastName) {
        errors.push(`Row ${i}: missing required fields (firstName, lastName, email)`);
        skipped++;
        continue;
      }

      const existing = await this.contactRepository.findOne({ where: { email: row.email } });
      if (existing) { skipped++; continue; }

      try {
        const tags = row.tags ? row.tags.split(';').filter(Boolean).map((name: string) => ({ name: name.trim() })) : [];
        await this.createContact({
          firstName: row.firstName, lastName: row.lastName, email: row.email,
          phone: row.phone, company: row.company, jobTitle: row.jobTitle, source: row.source,
          tags
        } as any);
        imported++;
      } catch (e) {
        errors.push(`Row ${i}: ${e.message}`);
        skipped++;
      }
    }
    return { imported, skipped, errors };
  }

  async updateDeal(dealId: string, dealData: any): Promise<any> {
    const deal = await this.dealRepository.findOne({ where: { id: dealId } });
    if (!deal) throw new Error('Deal not found');
    Object.assign(deal, dealData);
    return await this.dealRepository.save(deal);
  }

  async exportContactsVcf(): Promise<string> {
    const { contacts } = await this.getAllContacts(1, 10000);
    return contacts.map(c => [
      'BEGIN:VCARD',
      'VERSION:3.0',
      `FN:${c.firstName} ${c.lastName}`,
      `N:${c.lastName};${c.firstName};;;`,
      c.email    ? `EMAIL:${c.email}`           : '',
      c.phone    ? `TEL:${c.phone}`             : '',
      c.company  ? `ORG:${c.company}`           : '',
      c.jobTitle ? `TITLE:${c.jobTitle}`        : '',
      (c.tags || []).length ? `CATEGORIES:${(c.tags as any[]).map(t => t.name).join(',')}` : '',
      'END:VCARD',
    ].filter(Boolean).join('\r\n')).join('\r\n\r\n');
  }

  async importContactsVcf(vcfText: string): Promise<{ imported: number; skipped: number; errors: string[] }> {
    const cards = vcfText.split(/BEGIN:VCARD/i).filter(s => s.trim());
    let imported = 0, skipped = 0;
    const errors: string[] = [];

    for (let i = 0; i < cards.length; i++) {
      const card = cards[i];
      const get = (field: string) => {
        const match = card.match(new RegExp(`^${field}[^:]*:(.+)$`, 'mi'));
        return match ? match[1].trim() : '';
      };

      const fn = get('FN');
      const n  = get('N');
      let firstName = '', lastName = '';

      if (n) {
        const parts = n.split(';');
        lastName  = parts[0] || '';
        firstName = parts[1] || '';
      } else if (fn) {
        const parts = fn.split(' ');
        firstName = parts[0] || '';
        lastName  = parts.slice(1).join(' ') || '';
      }

      const email = get('EMAIL');
      if (!email || !firstName) { skipped++; errors.push(`Card ${i + 1}: missing email or name`); continue; }

      const existing = await this.contactRepository.findOne({ where: { email } });
      if (existing) { skipped++; continue; }

      try {
        const tagNames = get('CATEGORIES').split(',').map(t => t.trim()).filter(Boolean);
        await this.createContact({
          firstName, lastName, email,
          phone:    get('TEL'),
          company:  get('ORG'),
          jobTitle: get('TITLE'),
          tags: tagNames,
        } as any);
        imported++;
      } catch (e) {
        errors.push(`Card ${i + 1}: ${e.message}`);
        skipped++;
      }
    }
    return { imported, skipped, errors };
  }

  // SETTINGS
  async getSettings(): Promise<Record<string, any>> {
    const rows = await this.settingsRepository.find();
    const result: Record<string, any> = {};
    rows.forEach(r => { result[r.key] = r.value; });
    return result;
  }

  async saveSettings(settings: Record<string, any>): Promise<void> {
    for (const [key, value] of Object.entries(settings)) {
      await this.settingsRepository.save({ key, value });
    }
  }
}
