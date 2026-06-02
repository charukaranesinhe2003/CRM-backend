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

@Controller('fields')
export class ContactFieldController {
  constructor(private readonly fieldService: ContactFieldService) {}

  @Get()
  async findAll(@Query('activeOnly') activeOnly?: string) {
    const active = activeOnly === 'true';
    return this.fieldService.findAll(active);
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  async create(@Body() createDto: CreateContactFieldDto) {
    return this.fieldService.create(createDto);
  }

  @Put('reorder')
  async reorder(@Body('fieldIds') fieldIds: string[]) {
    return this.fieldService.reorder(fieldIds);
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    return this.fieldService.findOne(id);
  }

  @Put(':id')
  async update(
    @Param('id') id: string,
    @Body() updateDto: UpdateContactFieldDto,
  ) {
    return this.fieldService.update(id, updateDto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(@Param('id') id: string) {
    await this.fieldService.remove(id);
  }

  @Put(':id/toggle')
  async toggleActive(@Param('id') id: string) {
    return this.fieldService.toggleActive(id);
  }
}
