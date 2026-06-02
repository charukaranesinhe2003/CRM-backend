import { Controller, Get, Post, Body, Param, Put, Delete, Patch, Query, HttpException, HttpStatus } from '@nestjs/common';
import { CampaignService } from './campaign.service';
import { CreateCampaignDto } from './dto/create-campaign.dto';
import { UpdateCampaignDto } from './dto/update-campaign.dto';
import { CampaignStatus } from './entities/campaign.entity';

@Controller('campaigns')
export class CampaignController {
  constructor(private readonly campaignService: CampaignService) {}

  @Post()
  create(@Body() createDto: CreateCampaignDto) {
    this.validateDates(createDto.startDate, createDto.endDate);
    if (createDto.budget !== undefined && createDto.budget <= 0) {
      throw new HttpException('budget must be greater than zero', HttpStatus.BAD_REQUEST);
    }
    return this.campaignService.create(createDto);
  }

  @Get()
  findAll(@Query('page') page?: string, @Query('limit') limit?: string) {
    const pageNum = parseInt(page) || 1;
    const limitNum = parseInt(limit) || 20;
    if (pageNum <= 0 || limitNum <= 0) {
      throw new HttpException('Page and limit must be positive numbers', HttpStatus.BAD_REQUEST);
    }
    return this.campaignService.findAll(pageNum, limitNum);
  }

  @Get('compare')
  compare(@Query('ids') ids?: string) {
    if (!ids || ids.trim() === '') {
      throw new HttpException('At least 2 campaign ids are required for comparison', HttpStatus.BAD_REQUEST);
    }
    const idList = ids.split(',').map(id => id.trim()).filter(id => id !== '');
    if (idList.length < 2) {
      throw new HttpException('At least 2 campaign ids are required for comparison', HttpStatus.BAD_REQUEST);
    }
    if (idList.length > 10) {
      throw new HttpException('Comparison is limited to 10 campaigns', HttpStatus.BAD_REQUEST);
    }
    return this.campaignService.compare(idList);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.campaignService.findOne(id);
  }

  @Put(':id')
  update(@Param('id') id: string, @Body() updateDto: UpdateCampaignDto) {
    this.validateDates(updateDto.startDate, updateDto.endDate);
    return this.campaignService.update(id, updateDto);
  }

  @Patch(':id/status')
  updateStatus(@Param('id') id: string, @Body('status') status: string) {
    const validStatuses = Object.values(CampaignStatus);
    if (!validStatuses.includes(status as CampaignStatus)) {
      throw new HttpException(`Invalid status. Accepted values: ${validStatuses.join(', ')}`, HttpStatus.BAD_REQUEST);
    }
    return this.campaignService.updateStatus(id, status as CampaignStatus);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.campaignService.remove(id);
  }
  
  @Get(':id/roi')
  calculateRoi(@Param('id') id: string) {
    return this.campaignService.calculateRoi(id);
  }

  @Post(':id/ab-test')
  createABTest(@Param('id') id: string, @Body() body: any) {
    if (!body.variationA || !body.variationB) {
      throw new HttpException('variationA and variationB are required', HttpStatus.BAD_REQUEST);
    }
    if (!body.variationA.platform || !body.variationA.message) {
      throw new HttpException('variationA missing platform or message', HttpStatus.BAD_REQUEST);
    }
    if (!body.variationB.platform || !body.variationB.message) {
      throw new HttpException('variationB missing platform or message', HttpStatus.BAD_REQUEST);
    }
    return this.campaignService.createABTest(id, body.variationA, body.variationB);
  }

  @Get(':id/ab-test')
  getABTest(@Param('id') id: string) {
    return this.campaignService.getABTest(id);
  }

  private validateDates(startDate?: Date | string, endDate?: Date | string) {
    if (startDate && endDate) {
      const start = new Date(startDate);
      const end = new Date(endDate);
      if (end <= start) {
        throw new HttpException('endDate must be after startDate', HttpStatus.BAD_REQUEST);
      }
    }
  }
}
