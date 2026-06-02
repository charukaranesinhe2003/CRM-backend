import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
} from 'typeorm';
import { ContactValue } from './contact-value.entity';

/**
 * ContactField Entity
 * 
 * Defines the structure of dynamic form fields.
 * Admins create these fields to customize the contact form.
 * 
 * Learning Note:
 * - This is the "schema" for dynamic fields
 * - Each field has a type (text, email, dropdown, etc.)
 * - sortOrder controls the display order in forms
 * - options stores dropdown/radio/checkbox choices as JSON
 */
@Entity('contact_fields')
export class ContactField {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 255 })
  label: string; // Display name: "Phone Number"

  @Column({ type: 'varchar', length: 255, unique: true })
  fieldKey: string; // Internal key: "phone_number"

  @Column({
    type: 'enum',
    enum: [
      'text',
      'textarea',
      'email',
      'number',
      'date',
      'dropdown',
      'checkbox',
      'radio',
      'file',
    ],
    default: 'text',
  })
  type: string;

  @Column({ type: 'boolean', default: false })
  required: boolean;

  @Column({ type: 'jsonb', nullable: true })
  options: string[]; // For dropdown, radio, checkbox: ["Option 1", "Option 2"]

  @Column({ type: 'boolean', default: true })
  active: boolean;

  @Column({ type: 'int', default: 0 })
  sortOrder: number;

  @Column({ type: 'varchar', length: 500, nullable: true })
  placeholder: string;

  @Column({ type: 'varchar', length: 500, nullable: true })
  helpText: string;

  @Column({ type: 'int', nullable: true })
  maxLength: number;

  @Column({ type: 'int', nullable: true })
  minLength: number;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  // Relationship: One field can have many values (from different contacts)
  @OneToMany(() => ContactValue, (contactValue) => contactValue.field)
  values: ContactValue[];
}
