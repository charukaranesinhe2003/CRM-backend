/**
 * UpdateContactFieldDto
 * 
 * Data Transfer Object for updating an existing field.
 * All properties are optional since you might only update some fields.
 * 
 * Learning Note - Partial Updates:
 * Using Partial<> or making all fields optional allows PATCH requests
 * where you only send the fields you want to change.
 */

export class UpdateContactFieldDto {
  label?: string;
  type?: 'text' | 'textarea' | 'email' | 'number' | 'date' | 'dropdown' | 'checkbox' | 'radio' | 'file';
  required?: boolean;
  options?: string[];
  active?: boolean;
  sortOrder?: number;
  placeholder?: string;
  helpText?: string;
  maxLength?: number;
  minLength?: number;
}
