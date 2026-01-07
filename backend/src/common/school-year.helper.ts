import { BadRequestException } from '@nestjs/common';
import { Repository } from 'typeorm';
import { SchoolYear } from 'src/schoolYear/entities/school-year.entity';

export async function getActiveSchoolYear(
  schoolYearRepo: Repository<SchoolYear>,
): Promise<SchoolYear> {
  const year = await schoolYearRepo.findOne({ where: { isActive: true } });
  if (!year) throw new BadRequestException('Aucune année scolaire active');
  return year;
}
