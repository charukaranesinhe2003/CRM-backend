import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  HttpCode,
  HttpStatus,
  Header,
} from '@nestjs/common';
import { ContactService } from '../services/contact.service';
import { CreateContactDto } from '../dto/create-contact.dto';
import { UpdateContactDto } from '../dto/update-contact.dto';

/**
 * ContactController
 * 
 * Handles HTTP requests for contact management.
 * Used by both customers (registration) and admins (management).
 * 
 * Learning Note - Query Parameters:
 * Query params are optional filters in the URL:
 * /contacts?page=1&limit=10&search=john
 */

@Controller('contacts')
export class ContactController {
  constructor(private readonly contactService: ContactService) {}

  /**
   * GET /contacts?page=1&limit=10&search=john&activeOnly=true
   * Get all contacts with pagination and search
   */
  @Get()
  async findAll(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('search') search?: string,
    @Query('activeOnly') activeOnly?: string,
  ) {
    const pageNum = parseInt(page) || 1;
    const limitNum = parseInt(limit) || 10;
    const active = activeOnly !== 'false'; // Default true

    return this.contactService.findAll(pageNum, limitNum, search, active);
  }

  /**
   * GET /contacts/:id
   * Get a single contact by ID
   */
  @Get(':id')
  async findOne(@Param('id') id: string) {
    return this.contactService.findOne(id);
  }

  /**
   * POST /contacts
   * Create a new contact (Customer registration)
   * 
   * Learning Note - Public Endpoint:
   * This endpoint should be accessible without authentication
   * so customers can register themselves.
   */
  @Post()
  @HttpCode(HttpStatus.CREATED)
  async create(@Body() createDto: CreateContactDto) {
    return this.contactService.create(createDto);
  }

  /**
   * PUT /contacts/:id
   * Update an existing contact
   */
  @Put(':id')
  async update(
    @Param('id') id: string,
    @Body() updateDto: UpdateContactDto,
  ) {
    return this.contactService.update(id, updateDto);
  }

  /**
   * DELETE /contacts/:id
   * Soft delete a contact
   */
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(@Param('id') id: string) {
    await this.contactService.remove(id);
  }

  /**
   * DELETE /contacts/:id/hard
   * Permanently delete a contact
   */
  @Delete(':id/hard')
  @HttpCode(HttpStatus.NO_CONTENT)
  async hardDelete(@Param('id') id: string) {
    await this.contactService.hardDelete(id);
  }

  /**
   * PUT /contacts/:id/restore
   * Restore a soft-deleted contact
   */
  @Put(':id/restore')
  async restore(@Param('id') id: string) {
    return this.contactService.restore(id);
  }

  /**
   * GET /contacts/export/csv
   * Export all contacts to CSV
   * 
   * Learning Note - File Download:
   * We set Content-Type and Content-Disposition headers
   * to trigger a file download in the browser.
   */
  @Get('export/csv')
  @Header('Content-Type', 'text/csv')
  @Header('Content-Disposition', 'attachment; filename="contacts.csv"')
  async exportCSV() {
    return this.contactService.exportToCSV();
  }
}
