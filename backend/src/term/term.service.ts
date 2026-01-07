import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Term } from './entities/term.entity';
import { SchoolYear } from 'src/schoolYear/entities/school-year.entity';
import { getActiveSchoolYear } from '../common/school-year.helper';

type CreateTermDto = { name: string; startDate: string; endDate: string; schoolYearId?: number };
type UpdateTermDto = Partial<Omit<CreateTermDto, 'schoolYearId'>> & { isActive?: boolean };

@Injectable()
export class TermsService {
  constructor(
    @InjectRepository(Term) private termRepo: Repository<Term>,
    @InjectRepository(SchoolYear) private schoolYearRepo: Repository<SchoolYear>,
  ) {}

  async create(dto: CreateTermDto) {
    const schoolYear = dto.schoolYearId
      ? await this.schoolYearRepo.findOne({ where: { id: dto.schoolYearId } })
      : await getActiveSchoolYear(this.schoolYearRepo);

    if (!schoolYear) throw new BadRequestException('SchoolYear introuvable');

    if (!dto.startDate || !dto.endDate) throw new BadRequestException('Dates invalides');

    const term = this.termRepo.create({
      name: dto.name,
      startDate: dto.startDate,
      endDate: dto.endDate,
      schoolYear,
    });

    return this.termRepo.save(term);
  }

  async list(schoolYearId?: number) {
    const schoolYear = schoolYearId
      ? await this.schoolYearRepo.findOne({ where: { id: schoolYearId } })
      : await getActiveSchoolYear(this.schoolYearRepo);

    return this.termRepo.find({
      where: { schoolYear: { id: schoolYear?.id } },
      order: { startDate: 'ASC' as const },
    });
  }

  async update(id: number, dto: UpdateTermDto) {
    const term = await this.termRepo.findOne({ where: { id } });
    if (!term) throw new NotFoundException('Trimestre introuvable');
    Object.assign(term, dto);
    return this.termRepo.save(term);
  }

  async findByDate(schoolYearId: number, date: string) {
    return this.termRepo
      .createQueryBuilder('t')
      .where('t.schoolYearId = :y', { y: schoolYearId })
      .andWhere(':d BETWEEN t.startDate AND t.endDate', { d: date })
      .getOne();
  }
}
