import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { faker } from '@faker-js/faker';

import { Contact } from '../entities/contact.entity';
import { Interaction, InteractionType, InteractionChannel } from '../entities/interaction.entity';
import { Deal, DealStatus } from '../entities/deal.entity';
import { PipelineStage } from '../entities/pipeline-stage.entity';

@Injectable()
export class SeedService {
  private readonly logger = new Logger(SeedService.name);

  constructor(
    @InjectRepository(Contact)
    private readonly contactRepository: Repository<Contact>,
    @InjectRepository(Interaction)
    private readonly interactionRepository: Repository<Interaction>,
    @InjectRepository(Deal)
    private readonly dealRepository: Repository<Deal>,
    @InjectRepository(PipelineStage)
    private readonly pipelineStageRepository: Repository<PipelineStage>,
  ) {}

  async seedUltraRealistic(): Promise<{ message: string; details: any }> {
    this.logger.log('Starting ultra-realistic CRM seed...');

    // Clear existing data (in correct order to prevent FK violations)
    await this.interactionRepository.delete({});
    await this.dealRepository.delete({});
    await this.contactRepository.delete({});
    await this.pipelineStageRepository.delete({});

    // 1. Seed Pipeline Stages
    const stages = [
      { name: 'Lead IN', order: 1, color: '#3B82F6' },
      { name: 'Contact Made', order: 2, color: '#8B5CF6' },
      { name: 'Qualified', order: 3, color: '#F59E0B' },
      { name: 'Proposal Presented', order: 4, color: '#F97316' },
      { name: 'Negotiation', order: 5, color: '#EF4444' },
      { name: 'Closed Won', order: 6, color: '#10B981' },
      { name: 'Closed Lost', order: 7, color: '#6B7280' },
    ];

    const savedStages = await Promise.all(
      stages.map(stage => this.pipelineStageRepository.save(this.pipelineStageRepository.create(stage)))
    );

    // 2. Seed Contacts
    const contactsToSave = [];
    for (let i = 0; i < 50; i++) {
      contactsToSave.push(this.contactRepository.create({
        firstName: faker.person.firstName(),
        lastName: faker.person.lastName(),
        email: faker.internet.email().toLowerCase(),
        phone: faker.phone.number({ style: 'national' }),
        company: faker.company.name(),
        jobTitle: faker.person.jobTitle(),
        avatar: faker.image.avatar(),
        source: faker.helpers.arrayElement(['Website', 'Referral', 'LinkedIn', 'Cold Call', 'Trade Show']),
        leadScore: faker.number.int({ min: 10, max: 100 }),
        isActive: true,
      }));
    }
    const savedContacts = await this.contactRepository.save(contactsToSave);

    // 3. Seed Deals & Interactions
    let dealsCreated = 0;
    let interactionsCreated = 0;

    for (const contact of savedContacts) {
      // Create 1-3 deals for each contact (or none)
      const numDeals = faker.number.int({ min: 0, max: 3 });
      for (let i = 0; i < numDeals; i++) {
        const stage = faker.helpers.arrayElement(savedStages);
        
        let status = DealStatus.LEAD;
        if (stage.name === 'Closed Won') status = DealStatus.CLOSED_WON;
        else if (stage.name === 'Closed Lost') status = DealStatus.CLOSED_LOST;
        else if (stage.name === 'Proposal Presented' || stage.name === 'Negotiation') status = DealStatus.NEGOTIATION;
        else if (stage.name === 'Qualified') status = DealStatus.QUALIFIED;

        await this.dealRepository.save(this.dealRepository.create({
          title: `${contact.company} - ${faker.commerce.productName()} Deal`,
          value: faker.number.int({ min: 1000, max: 50000 }),
          status,
          probability: faker.number.int({ min: 10, max: 90 }),
          expectedCloseDate: faker.date.future(),
          description: faker.lorem.paragraph(),
          contact: contact,
          currentStage: stage,
        }));
        dealsCreated++;
      }

      // Create 2-5 interactions per contact
      const numInteractions = faker.number.int({ min: 2, max: 5 });
      for (let i = 0; i < numInteractions; i++) {
        await this.interactionRepository.save(this.interactionRepository.create({
          contact: contact,
          type: faker.helpers.enumValue(InteractionType),
          channel: faker.helpers.enumValue(InteractionChannel),
          subject: faker.hacker.phrase(),
          content: faker.lorem.sentences(2),
          direction: faker.helpers.arrayElement(['inbound', 'outbound']),
          sentiment: faker.number.int({ min: -5, max: 5 }),
        }));
        interactionsCreated++;
      }
    }

    this.logger.log(`Seeding complete. Stages: ${savedStages.length}, Contacts: ${savedContacts.length}, Deals: ${dealsCreated}, Interactions: ${interactionsCreated}`);

    return {
      message: 'Ultra-realistic CRM seed completed successfully',
      details: {
        stages: savedStages.length,
        contacts: savedContacts.length,
        deals: dealsCreated,
        interactions: interactionsCreated,
      }
    };
  }
}
