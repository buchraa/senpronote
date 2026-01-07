// src/teaching/dto/assign-subjects-to-teacher.dto.ts
import { IsArray, IsInt, ArrayNotEmpty, ArrayUnique, IsOptional } from 'class-validator';

export class AssignSubjectsToTeacherDto {
  @IsInt()
  teacherId: number;

  @IsArray()
  @ArrayNotEmpty()
  @ArrayUnique()
  subjectIds: number[];

  @IsOptional()
  @IsInt()
  schoolYearId?: number;
}
