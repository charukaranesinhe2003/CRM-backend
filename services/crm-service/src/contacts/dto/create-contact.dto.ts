/**
 * CreateContactDto
 * 
 * Data Transfer Object for creating a new contact.
 * 
 * Learning Note - Dynamic Data Structure:
 * The 'customFields' property is a key-value object where:
 * - Key: fieldKey (e.g., "phone_number")
 * - Value: the actual value (e.g., "555-1234")
 * 
 * Example:
 * {
 *   "email": "john@example.com",
 *   "firstName": "John",
 *   "lastName": "Doe",
 *   "customFields": {
 *     "phone_number": "555-1234",
 *     "company": "Acme Corp",
 *     "job_title": "Manager"
 *   }
 * }
 */

export class CreateContactDto {
  email?: string;
  firstName?: string;
  lastName?: string;
  profileImage?: string;
  
  // Dynamic fields: { fieldKey: value }
  customFields?: Record<string, any>;
}
