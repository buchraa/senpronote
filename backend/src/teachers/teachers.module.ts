import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TeachersService } from './teachers.service';
import { TeachersController } from './teachers.controller';
import { Teacher } from './entities/teacher.entity';
import { Subject } from '../subjects/entities/subject.entity';
import { ClassGroup } from '../classes/entities/class-group.entity';
import { Evaluation } from 'src/evaluations/entities/evaluation.entity';
import { Grade } from 'src/grades/entities/grade.entity';
import { Student } from 'src/students/entities/student.entity';
import { TeacherScopeController } from './teacher-scope.controller';
import { SchoolYear } from 'src/schoolYear/entities/school-year.entity';
import { TeachingAssignment } from './entities/teaching-assignment.entity';
import { SchoolYearService } from 'src/schoolYear/schoolYear.service';

@Module({
  imports: [TypeOrmModule.forFeature([TeachingAssignment, SchoolYear, Teacher, Evaluation, Grade, Student, Subject, ClassGroup])],
  controllers: [TeachersController, TeacherScopeController],
  providers: [TeachersService, SchoolYearService],
  exports: [TeachersService],
  
})
export class TeachersModule {}
