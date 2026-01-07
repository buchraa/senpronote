import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Subject } from './entities/subject.entity';
import { SubjectsController } from './subject.controller';
import { SubjectsService } from './subjects.service';
import { SchoolYear } from 'src/schoolYear/entities/school-year.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Subject, SchoolYear])],
  exports: [TypeOrmModule],
  controllers: [SubjectsController],
    providers: [SubjectsService],
  
  

})
export class SubjectsModule {}
