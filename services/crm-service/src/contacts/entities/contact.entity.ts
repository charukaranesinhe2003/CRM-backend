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
 * Contact Entity
 * 
 * Represents a customer/contact in the system.
 * This is the main record that stores basic contact information.
 * 
 * Learning Note:
 * - @Entity() marks this class as a database table
 * - Each property with @Column() becomes a database column
 * - @OneToMany creates a relationship: one contact has many field values
 */
@Entity('contacts')
export class Contact {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  email: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  firstName: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  lastName: string;

  @Column({ type: 'varchar', length: 500, nullable: true })
  profileImage: string;

  @Column({ type: 'boolean', default: true })
  isActive: boolean;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  deletedAt: Date;

  // Relationship: One contact has many custom field values
  @OneToMany(() => ContactValue, (contactValue) => contactValue.contact, {
    cascade: true,
    eager: true, // Automatically load values when loading contact
  })
  values: ContactValue[];
}
