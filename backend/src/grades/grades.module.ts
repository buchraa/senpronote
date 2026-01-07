import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Grade } from './entities/grade.entity';
import { GradesService } from './grades.service';
import { GradesController } from './grades.controller';
import { Evaluation } from '../evaluations/entities/evaluation.entity';
import { Student } from '../students/entities/student.entity';
import { ClassGroup } from '../classes/entities/class-group.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Grade, Evaluation, Student, ClassGroup])],
  controllers: [GradesController],
  providers: [GradesService],
  exports: [GradesService, TypeOrmModule],
})
export class GradesModule {}
