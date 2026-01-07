import { IsInt, IsNumber, IsOptional, IsString, IsIn } from 'class-validator';
import type { EvaluationType } from '../entities/evaluation.entity';

export class CreateEvaluationDto {
  @IsInt()
  subjectId: number;

  @IsInt()
  classGroupId: number;

  @IsInt()
  schoolYearId: number;

  @IsString()
  title: string;
  
  @IsString()
  date: string;

  @IsIn(['CONTROL', 'EXAM', 'HOMEWORK'])
  type: EvaluationType;

  @IsOptional()
  @IsNumber()
  maxScore?: number;

  @IsInt()
  trimester: 1 | 2 | 3;
}
