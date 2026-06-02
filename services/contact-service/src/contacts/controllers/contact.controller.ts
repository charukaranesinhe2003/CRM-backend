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
  ParseUUIDPipe,
} from '@nestjs/common';
import { ContactService } from '../services/contact.service';
import { CreateContactDto } from '../dto/create-contact.dto';
import { UpdateContactDto } from '../dto/update-contact.dto';
import { ContactQueryDto } from '../dto/contact-query.dto';

@Controller('contacts')
export class ContactController {
  constructor(private readonly contactService: ContactService) {}

  @Get('export/csv')
  @Header('Content-Type', 'text/csv')
  @Header('Content-Disposition', 'attachment; filename="contacts.csv"')
  async exportCSV() {
    return this.contactService.exportToCSV();
  }

  @Get()
  async findAll(@Query() query: ContactQueryDto) {
    return this.contactService.findAll(query);
  }

  @Get(':id')
  async findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.contactService.findOne(id);
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  async create(@Body() createDto: CreateContactDto) {
    return this.contactService.create(createDto);
  }

  @Put(':id')
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateDto: UpdateContactDto,
  ) {
    return this.contactService.update(id, updateDto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(@Param('id', ParseUUIDPipe) id: string) {
    await this.contactService.remove(id);
  }

  @Delete(':id/hard')
  @HttpCode(HttpStatus.NO_CONTENT)
  async hardDelete(@Param('id', ParseUUIDPipe) id: string) {
    await this.contactService.hardDelete(id);
  }

  @Put(':id/restore')
  async restore(@Param('id', ParseUUIDPipe) id: string) {
    return this.contactService.restore(id);
  }

  // --- Identity Resolution ---

  @Post('resolve')
  async resolveOrCreate(
    @Body() body: { platform: string; platformUserId: string; name?: string; profilePicUrl?: string; platformUsername?: string },
  ) {
    return this.contactService.resolveOrCreateContact(
      body.platform,
      body.platformUserId,
      body.name,
      body.profilePicUrl,
      body.platformUsername,
    );
  }

  @Post(':id/identities')
  @HttpCode(HttpStatus.CREATED)
  async addIdentity(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: { platform: string; platformUserId: string; profilePicUrl?: string; platformUsername?: string },
  ) {
    return this.contactService.addIdentity(id, body.platform, body.platformUserId, body.profilePicUrl, body.platformUsername);
  }

  @Delete(':id/identities/:identityId')
  @HttpCode(HttpStatus.NO_CONTENT)
  async removeIdentity(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('identityId', ParseUUIDPipe) identityId: string,
  ) {
    await this.contactService.removeIdentity(id, identityId);
  }

  // --- Tags ---

  @Post(':id/tags')
  @HttpCode(HttpStatus.NO_CONTENT)
  async addTag(
    @Param('id', ParseUUIDPipe) id: string,
    @Body('tagId', ParseUUIDPipe) tagId: string,
  ) {
    await this.contactService.addTag(id, tagId);
  }

  @Delete(':id/tags/:tagId')
  @HttpCode(HttpStatus.NO_CONTENT)
  async removeTag(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('tagId', ParseUUIDPipe) tagId: string,
  ) {
    await this.contactService.removeTag(id, tagId);
  }

  // --- Merge ---

  @Post('merge')
  async merge(@Body() body: { primaryId: string; secondaryId: string }) {
    return this.contactService.mergeContacts(body.primaryId, body.secondaryId);
  }
}
