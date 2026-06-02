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
} from '@nestjs/common';
import { ContactFieldService } from '../services/contact-field.service';
import { CreateContactFieldDto } from '../dto/create-contact-field.dto';
import { UpdateContactFieldDto } from '../dto/update-contact-field.dto';

/**
 * ContactFieldController
 * 
 * Handles HTTP requests for field management (Admin operations).
 * 
 * Learning Note - REST API Design:
 * - GET /fields - List all fields
 * - GET /fields/:id - Get one field
 * - POST /fields - Create new field
 * - PUT /fields/:id - Update field
 * - DELETE /fields/:id - Delete field
 * - PUT /fields/:id/toggle - Toggle active status
 * - PUT /fields/reorder - Reorder fields
 * 
 * Each method maps to an HTTP verb + URL pattern.
 */

@Controller('fields')
export class ContactFieldController {
  constructor(private readonly fieldService: ContactFieldService) {}

  /**
   * GET /fields?activeOnly=true
   * Get all fields, optionally filter by active status
   */
  @Get()
  async findAll(@Query('activeOnly') activeOnly?: string) {
    const active = activeOnly === 'true';
    return this.fieldService.findAll(active);
  }

  /**
   * GET /fields/:id
   * Get a single field by ID
   */
  @Get(':id')
  async findOne(@Param('id') id: string) {
    return this.fieldService.findOne(id);
  }

  /**
   * POST /fields
   * Create a new field
   * 
   * Learning Note - Request Body:
   * @Body() decorator extracts JSON from request body.
   * The DTO validates the structure.
   */
  @Post()
  @HttpCode(HttpStatus.CREATED)
  async create(@Body() createDto: CreateContactFieldDto) {
    return this.fieldService.create(createDto);
  }

  /**
   * PUT /fields/:id
   * Update an existing field
   */
  @Put(':id')
  async update(
    @Param('id') id: string,
    @Body() updateDto: UpdateContactFieldDto,
  ) {
    return this.fieldService.update(id, updateDto);
  }

  /**
   * DELETE /fields/:id
   * Delete a field
   */
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(@Param('id') id: string) {
    await this.fieldService.remove(id);
  }

  /**
   * PUT /fields/:id/toggle
   * Toggle field active status
   */
  @Put(':id/toggle')
  async toggleActive(@Param('id') id: string) {
    return this.fieldService.toggleActive(id);
  }

  /**
   * PUT /fields/reorder
   * Reorder fields (for drag-and-drop)
   * 
   * Body: { fieldIds: ["id1", "id2", "id3"] }
   */
  @Put('reorder')
  async reorder(@Body('fieldIds') fieldIds: string[]) {
    return this.fieldService.reorder(fieldIds);
  }
}
