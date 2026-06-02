import { Controller, Get, Post, Body, Patch, Param, Delete } from '@nestjs/common';
import { PipelineService } from './pipeline.service';
import { PipelineStagesService } from './pipeline-stages.service';
import { LossReasonsService } from './loss-reasons.service';

@Controller('pipeline')
export class PipelineController {
  constructor(
    private readonly pipelineService: PipelineService,
    private readonly stagesService: PipelineStagesService,
  ) {}

  @Get('board')
  getBoard() {
    return this.pipelineService.getPipelineBoard();
  }

  @Patch('move')
  moveDeal(@Body() body: { dealId: string; targetStageId: string; lossReasonId?: string; customLossReason?: string }) {
    return this.pipelineService.moveDeal(body.dealId, body.targetStageId, body.lossReasonId, body.customLossReason);
  }

  @Get('stages')
  getStages() {
    return this.stagesService.findAll();
  }

  @Post('stages')
  createStage(@Body() body: { name: string; color?: string; order: number; systemStatus?: string }) {
    return this.stagesService.create(body);
  }

  @Delete('stages/:id')
  deleteStage(@Param('id') id: string) {
    return this.stagesService.remove(id);
  }
}

@Controller('settings/loss-reasons')
export class LossReasonsController {
  constructor(private readonly lossReasonsService: LossReasonsService) {}

  @Get()
  getReasons() {
    return this.lossReasonsService.findAll();
  }

  @Post()
  createReason(@Body() body: { name: string }) {
    return this.lossReasonsService.create(body);
  }

  @Delete(':id')
  deactivateReason(@Param('id') id: string) {
    return this.lossReasonsService.deactivate(id);
  }
}
