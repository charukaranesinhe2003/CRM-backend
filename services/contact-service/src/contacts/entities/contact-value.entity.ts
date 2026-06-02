import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';
import { Contact } from './contact.entity';
import { ContactField } from './contact-field.entity';

/**
 * ContactValue Entity
 * 
 * Stores the actual values for dynamic fields.
 * This is the "bridge" between contacts and fields.
 * 
 * Learning Note - EAV Pattern:
 * Instead of adding columns for each field, we store:
 * - Entity: Which contact (contactId)
 * - Attribute: Which field (fieldId)
 * - Value: The actual data (value)
 * 
 * Example:
 * Contact "John Doe" has field "Phone Number" with value "555-1234"
 * This creates one ContactValue record linking them together.
 */
@Entity('contact_values')
export class ContactValue {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  contactId: string;

  @Column({ type: 'uuid' })
  fieldId: string;

  @Column({ type: 'text', nullable: true })
  value: string; // Stores all values as text (we'll parse based on field type)

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  // Relationship: Many values belong to one contact
  @ManyToOne(() => Contact, (contact) => contact.values, {
    onDelete: 'CASCADE', // Delete values when contact is deleted
  })
  @JoinColumn({ name: 'contactId' })
  contact: Contact;

  // Relationship: Many values belong to one field definition
  @ManyToOne(() => ContactField, (field) => field.values, {
    onDelete: 'CASCADE', // Delete values when field is deleted
  })
  @JoinColumn({ name: 'fieldId' })
  field: ContactField;
}
