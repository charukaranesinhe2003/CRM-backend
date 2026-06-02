import { Module } from '@nestjs/common';
import { PipelineController, LossReasonsController } from './pipeline.controller';
import { PipelineService } from './pipeline.service';
import { PipelineStagesService } from './pipeline-stages.service';
import { LossReasonsService } from './loss-reasons.service';
import { PrismaModule } from '../prisma/prisma.module';

@Module({
  imports: [PrismaModule],
  controllers: [PipelineController, LossReasonsController],
  providers: [PipelineService, PipelineStagesService, LossReasonsService],
  exports: [PipelineService],
})
export class PipelineModule {}
