import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Contact } from './entities/contact.entity';
import { ContactField } from './entities/contact-field.entity';
import { ContactValue } from './entities/contact-value.entity';
import { ContactController } from './controllers/contact.controller';
import { ContactFieldController } from './controllers/contact-field.controller';
import { ContactService } from './services/contact.service';
import { ContactFieldService } from './services/contact-field.service';

/**
 * ContactsModule
 * 
 * NestJS module that bundles all contact-related components.
 * 
 * Learning Note - Module Pattern:
 * Modules organize code into cohesive blocks.
 * This module contains:
 * - Entities (database models)
 * - Controllers (API endpoints)
 * - Services (business logic)
 * 
 * TypeOrmModule.forFeature() registers entities with TypeORM.
 */

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Contact,
      ContactField,
      ContactValue,
    ]),
  ],
  controllers: [
    ContactController,
    ContactFieldController,
  ],
  providers: [
    ContactService,
    ContactFieldService,
  ],
  exports: [
    ContactService,
    ContactFieldService,
  ],
})
export class ContactsModule {}
