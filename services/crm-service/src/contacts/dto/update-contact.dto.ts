/**
 * UpdateContactDto
 * 
 * Data Transfer Object for updating an existing contact.
 * All fields are optional for partial updates.
 */

export class UpdateContactDto {
  email?: string;
  firstName?: string;
  lastName?: string;
  profileImage?: string;
  isActive?: boolean;
  
  // Dynamic fields: { fieldKey: value }
  customFields?: Record<string, any>;
}
