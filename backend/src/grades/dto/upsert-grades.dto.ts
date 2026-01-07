import { IsArray, IsInt, IsNumber, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';

export class UpsertGradeItemDto {
  @IsInt()
  studentId: number;

  @IsNumber()
  score: number;
}

export class UpsertGradesDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => UpsertGradeItemDto)
  items: UpsertGradeItemDto[];
}
