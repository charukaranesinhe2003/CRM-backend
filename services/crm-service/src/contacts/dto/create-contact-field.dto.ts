/**
 * CreateContactFieldDto
 * 
 * Data Transfer Object for creating a new field.
 * 
 * Learning Note - DTOs:
 * DTOs define the shape of data coming from API requests.
 * They help with:
 * 1. Validation - ensure data is correct before processing
 * 2. Type safety - TypeScript knows what properties exist
 * 3. Documentation - clear contract for API consumers
 * 
 * In production, you'd add class-validator decorators like:
 * @IsString(), @IsNotEmpty(), @IsEnum(), etc.
 */

export class CreateContactFieldDto {
  label: string; // "Phone Number"
  
  fieldKey: string; // "phone_number" (must be unique, lowercase, no spaces)
  
  type: 'text' | 'textarea' | 'email' | 'number' | 'date' | 'dropdown' | 'checkbox' | 'radio' | 'file';
  
  required?: boolean; // Is this field mandatory?
  
  options?: string[]; // For dropdown/radio/checkbox: ["Option 1", "Option 2"]
  
  active?: boolean; // Is field enabled?
  
  sortOrder?: number; // Display order (0, 1, 2...)
  
  placeholder?: string; // Placeholder text for input
  
  helpText?: string; // Help text shown below field
  
  maxLength?: number; // Max characters (for text fields)
  
  minLength?: number; // Min characters (for text fields)
}
