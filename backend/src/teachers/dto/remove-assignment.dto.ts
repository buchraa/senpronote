// src/teaching/dto/remove-assignment.dto.ts
import { IsInt, IsOptional } from 'class-validator';

export class RemoveAssignmentDto {
  @IsInt()
  teacherId: number;

  @IsInt()
  subjectId: number;

  @IsOptional()
  @IsInt()
  schoolYearId?: number;
}
