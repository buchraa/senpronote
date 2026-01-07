// src/teacher/dto/teacher-grades.dto.ts
import { IsArray, IsInt, IsNumber, IsOptional, Min, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';

export class StudentGradeRowDto {
  studentId: number;
  fullName: string;
  studentRef?: string | null;
  score?: number | null;
  coefficient?: number | null;
}

export class BulkGradeItemDto {
  @IsInt()
  studentId: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  score?: number | null;

  @IsOptional()
  @IsNumber()
  @Min(0)
  coefficient?: number | null;
}

export class BulkSaveGradesDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => BulkGradeItemDto)
  grades: BulkGradeItemDto[];
}
