import { 
  Controller, 
  Get, 
  Post, 
  Put, 
  Delete, 
  Param, 
  Body, 
  Query, 
  ParseUUIDPipe,
  HttpCode,
  HttpStatus,
  Res
} from '@nestjs/common';
import { Response } from 'express';
import { CrmService } from './crm.service';
import { SeedService } from './seed.service';
import { CreateContactDto } from '../dto/create-contact.dto';
import { UpdateContactDto } from '../dto/update-contact.dto';

@Controller('crm')
export class CrmController {
  constructor(
    private crmService: CrmService,
    private seedService: SeedService,
  ) {}

  // CONTACT ENDPOINTS
  @Get('contacts')
  async getContacts(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('search') search?: string
  ) {
    const pageNum = page ? parseInt(page) : 1;
    const limitNum = limit ? parseInt(limit) : 20;
    return await this.crmService.getAllContacts(pageNum, limitNum, search);
  }

  @Get('contacts/search')
  async searchContacts(@Body() filters: any) {
    return await this.crmService.searchContacts(filters);
  }

  @Get('contacts/:id')
  async getContact(@Param('id', ParseUUIDPipe) id: string) {
    return await this.crmService.getContactById(id);
  }

  @Post('contacts')
  @HttpCode(HttpStatus.CREATED)
  async createContact(@Body() createContactDto: CreateContactDto) {
    return await this.crmService.createContact(createContactDto);
  }

  @Put('contacts/:id')
  async updateContact(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateContactDto: UpdateContactDto
  ) {
    return await this.crmService.updateContact(id, updateContactDto);
  }

  @Delete('contacts/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async deleteContact(@Param('id', ParseUUIDPipe) id: string) {
    await this.crmService.deleteContact(id);
  }

  // INTERACTION ENDPOINTS
  @Get('contacts/:id/interactions')
  async getContactInteractions(@Param('id', ParseUUIDPipe) id: string) {
    return await this.crmService.getContactInteractions(id);
  }

  @Post('contacts/:id/interactions')
  @HttpCode(HttpStatus.CREATED)
  async addInteraction(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() interactionData: any
  ) {
    return await this.crmService.addInteraction(id, interactionData);
  }

  // DEAL ENDPOINTS
  @Get('deals')
  async getDeals(@Query('stageId') stageId?: string) {
    return await this.crmService.getDealsByStage(stageId);
  }

  @Post('contacts/:id/deals')
  @HttpCode(HttpStatus.CREATED)
  async createDeal(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dealData: any
  ) {
    return await this.crmService.createDeal(id, dealData);
  }

  @Put('deals/:id/stage')
  async updateDealStage(
    @Param('id', ParseUUIDPipe) dealId: string,
    @Body('stageId') stageId: string
  ) {
    return await this.crmService.updateDealStage(dealId, stageId);
  }

  @Put('deals/:id')
  async updateDeal(
    @Param('id', ParseUUIDPipe) dealId: string,
    @Body() dealData: any
  ) {
    return await this.crmService.updateDeal(dealId, dealData);
  }

  // PIPELINE ENDPOINTS
  @Get('pipeline/stages')
  async getPipelineStages() {
    return await this.crmService.getPipelineStages();
  }

  @Post('pipeline/stages')
  @HttpCode(HttpStatus.CREATED)
  async createPipelineStage(@Body() stageData: any) {
    return await this.crmService.createPipelineStage(stageData);
  }

  // TAG ENDPOINTS
  @Get('tags')
  async getTags() {
    return await this.crmService.getAllTags();
  }

  @Post('tags')
  @HttpCode(HttpStatus.CREATED)
  async createTag(@Body() tagData: any) {
    return await this.crmService.createTag(tagData);
  }

  // SEGMENT ENDPOINTS
  @Get('segments')
  async getSegments() {
    return await this.crmService.getAllSegments();
  }

  @Post('segments')
  @HttpCode(HttpStatus.CREATED)
  async createSegment(@Body() segmentData: any) {
    return await this.crmService.createSegment(segmentData);
  }

  @Put('segments/:id')
  async updateSegment(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() segmentData: any
  ) {
    return await this.crmService.updateSegment(id, segmentData);
  }

  @Delete('segments/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async deleteSegment(@Param('id', ParseUUIDPipe) id: string) {
    await this.crmService.deleteSegment(id);
  }

  @Post('segments/:id/evaluate')
  async evaluateSegment(@Param('id', ParseUUIDPipe) id: string) {
    return await this.crmService.evaluateSegment(id);
  }

  @Post('segments/preview')
  async previewSegment(@Body('conditions') conditions: any[]) {
    return await this.crmService.previewSegment(conditions || []);
  }

  @Put('segments/:id/contacts')
  async updateSegmentContacts(
    @Param('id', ParseUUIDPipe) id: string,
    @Body('contactIds') contactIds: string[]
  ) {
    return await this.crmService.updateSegmentContacts(id, contactIds);
  }

  // LEAD SCORING
  @Post('contacts/:id/calculate-score')
  async calculateLeadScore(@Param('id', ParseUUIDPipe) id: string) {
    const score = await this.crmService.calculateLeadScore(id);
    return { score };
  }

  // SETTINGS ENDPOINTS
  @Get('settings')
  async getSettings() {
    return await this.crmService.getSettings();
  }

  @Post('settings')
  async saveSettings(@Body() settings: Record<string, any>) {
    await this.crmService.saveSettings(settings);
    return { success: true };
  }

  // LEGACY ENDPOINT
  @Get('leads')
  getLeads() {
    return { message: 'CRM Service is running - use /crm/contacts for contact management' };
  }

  // IMPORT / EXPORT
  @Get('contacts/export/csv')
  async exportContacts(@Res() res: Response) {
    const csv = await this.crmService.exportContactsCsv();
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="contacts.csv"');
    res.send(csv);
  }

  @Post('contacts/import/csv')
  async importContacts(@Body() body: { csv: string }) {
    return await this.crmService.importContactsCsv(body.csv);
  }

  @Get('contacts/export/vcf')
  async exportContactsVcf(@Res() res: Response) {
    const vcf = await this.crmService.exportContactsVcf();
    res.setHeader('Content-Type', 'text/vcard');
    res.setHeader('Content-Disposition', 'attachment; filename="contacts.vcf"');
    res.send(vcf);
  }

  @Post('contacts/import/vcf')
  async importContactsVcf(@Body() body: { vcf: string }) {
    return await this.crmService.importContactsVcf(body.vcf);
  }

  // SEED ENDPOINT - populate ultra-realistic CRM dummy data
  @Post('seed/full')
  @HttpCode(HttpStatus.CREATED)
  async seedFull() {
    return await this.seedService.seedUltraRealistic();
  }
}
