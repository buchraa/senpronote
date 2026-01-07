import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Evaluation } from './entities/evaluation.entity';
import { CreateEvaluationDto } from './dto/create-evaluation.dto';
import { Subject } from '../subjects/entities/subject.entity';
import { ClassGroup } from '../classes/entities/class-group.entity';
import { SchoolYear } from '../schoolYear/entities/school-year.entity';

@Injectable()
export class EvaluationsService {
  constructor(
    @InjectRepository(Evaluation) private evalRepo: Repository<Evaluation>,
    @InjectRepository(Subject) private subjectRepo: Repository<Subject>,
    @InjectRepository(ClassGroup) private classRepo: Repository<ClassGroup>,
    @InjectRepository(SchoolYear) private yearRepo: Repository<SchoolYear>,
  ) {}

  async create(dto: CreateEvaluationDto, teacherId?: number) {
    const subject = await this.subjectRepo.findOne({ where: { id: dto.subjectId } });
    if (!subject) throw new NotFoundException('Matière introuvable');

    const classGroup = await this.classRepo.findOne({ where: { id: dto.classGroupId }, relations: ['teachers'] });
    if (!classGroup) throw new NotFoundException('Classe/Groupe introuvable');

    const schoolYear = await this.yearRepo.findOne({ where: { id: dto.schoolYearId } });
    if (!schoolYear) throw new NotFoundException('Année scolaire introuvable');

    // Filtrage teacher (optionnel mais recommandé)
    if (teacherId) {
      const teacherOwnsClass = (classGroup.teachers || []).some(t => t.id === teacherId);
      if (!teacherOwnsClass) throw new ForbiddenException("Vous n'avez pas accès à cette classe");
      // Pour la matière : si tu veux vérifier teacher->subjects, fais-le ici pour être strict.
    }

    if (dto.trimester < 1 || dto.trimester > 3) throw new BadRequestException('Trimester invalide');

    const ev = this.evalRepo.create({
      subject,
      classGroup,
      schoolYear,
      title: dto.title.trim(),
      type: dto.type,
      date: dto.date,
      teacherId: teacherId,
      maxScore: dto.maxScore ?? 20,
      trimester: dto.trimester,
    });

    return this.evalRepo.save(ev);
  }

  async listByClass(classGroupId: number, teacherId?: number) {
    // Option: vérifier accès teacher à la classe
    if (teacherId) {
      const classGroup = await this.classRepo.findOne({ where: { id: classGroupId }, relations: ['teachers'] });
      if (!classGroup) throw new NotFoundException('Classe introuvable');
      const ok = (classGroup.teachers || []).some(t => t.id === teacherId);
      if (!ok) throw new ForbiddenException("Vous n'avez pas accès à cette classe");
    }

    return this.evalRepo.find({
      where: { classGroup: { id: classGroupId } as any },
      order: { createdAt: 'DESC' },
    });
  }

  async getOne(evaluationId: number) {
    const ev = await this.evalRepo.findOne({ where: { id: evaluationId } });
    if (!ev) throw new NotFoundException('Évaluation introuvable');
    return ev;
  }
}
