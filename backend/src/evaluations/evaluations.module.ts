import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { EvaluationsService } from './evaluations.service';
import { EvaluationsController } from './evaluations.controller';
import { Evaluation } from './entities/evaluation.entity';
import { Subject } from '../subjects/entities/subject.entity';
import { ClassGroup } from '../classes/entities/class-group.entity';
import { SchoolYear } from '../schoolYear/entities/school-year.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Evaluation, Subject, ClassGroup, SchoolYear])],
  controllers: [EvaluationsController],
  providers: [EvaluationsService],
  exports: [EvaluationsService, TypeOrmModule],
})
export class EvaluationsModule {}
