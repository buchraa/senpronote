import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Subject } from './entities/subject.entity';
import { SchoolYear } from 'src/schoolYear/entities/school-year.entity';
import { getActiveSchoolYear } from '../common/school-year.helper';

type CreateSubjectDto = { name: string; code?: string; coefficient?: number; schoolYearId?: number };
type UpdateSubjectDto = Partial<Omit<CreateSubjectDto, 'schoolYearId'>> & { isActive?: boolean };

@Injectable()
export class SubjectsService {
  constructor(
    @InjectRepository(Subject) private subjectRepo: Repository<Subject>,
    @InjectRepository(SchoolYear) private schoolYearRepo: Repository<SchoolYear>,
  ) {}

  async create(dto: CreateSubjectDto) {
    const schoolYear = dto.schoolYearId
      ? await this.schoolYearRepo.findOne({ where: { id: dto.schoolYearId } })
      : await getActiveSchoolYear(this.schoolYearRepo);
    if (!schoolYear) throw new BadRequestException('SchoolYear introuvable');

    const subject = this.subjectRepo.create({
      name: dto.name,
      code: dto.code,
      coefficient: dto.coefficient ?? 1,
      schoolYear: schoolYear,
      isActive: true,
    });
    return this.subjectRepo.save(subject);
  }

  async list(schoolYearId?: number) {
    const schoolYear = schoolYearId
      ? await this.schoolYearRepo.findOne({ where: { id: schoolYearId } })
      : await getActiveSchoolYear(this.schoolYearRepo);

    return this.subjectRepo.find({
      where: { schoolYear: { id: schoolYear?.id }, isActive: true },
      order: { name: 'ASC' as const },
    });
  }

  async update(id: number, dto: UpdateSubjectDto) {
    const s = await this.subjectRepo.findOne({ where: { id } });
    if (!s) throw new NotFoundException('Matière introuvable');
    Object.assign(s, dto);
    return this.subjectRepo.save(s);
  }

  async findOne(id: number): Promise<Subject> {
    const subject = await this.subjectRepo.findOne({
      where: { id },
      //relations: ['children'],
    });
    if (!subject) {
      throw new NotFoundException(`Subject #${id} not found`);
    }
    return subject;
  }

  async remove(id: number): Promise<void> {
    const subject = await this.findOne(id);
    await this.subjectRepo.remove(subject);
  }
}
