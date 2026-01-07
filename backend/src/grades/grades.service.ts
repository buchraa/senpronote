import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { Grade } from './entities/grade.entity';
import { Evaluation } from '../evaluations/entities/evaluation.entity';
import { Student } from '../students/entities/student.entity';
import { UpsertGradesDto } from './dto/upsert-grades.dto';
import { ClassGroup } from '../classes/entities/class-group.entity';

@Injectable()
export class GradesService {
  constructor(
    @InjectRepository(Grade) private gradeRepo: Repository<Grade>,
    @InjectRepository(Evaluation) private evalRepo: Repository<Evaluation>,
    @InjectRepository(Student) private studentRepo: Repository<Student>,
    @InjectRepository(ClassGroup) private classRepo: Repository<ClassGroup>,
  ) {}

  // ✅ endpoint UI: liste élèves d’une classe + note (ou null) pour une évaluation
  async getStudentsWithGrades(evaluationId: number, classGroupId: number, teacherId?: number) {
    const ev = await this.evalRepo.findOne({ where: { id: evaluationId } });
    if (!ev) throw new NotFoundException('Évaluation introuvable');

    if (ev.classGroup?.id !== classGroupId) {
      throw new BadRequestException("Cette évaluation n'appartient pas à cette classe");
    }

    // Filtrage teacher : classe doit appartenir au teacher
    if (teacherId) {
      const classGroup = await this.classRepo.findOne({ where: { id: classGroupId }, relations: ['teachers'] });
      if (!classGroup) throw new NotFoundException('Classe introuvable');
      const ok = (classGroup.teachers || []).some(t => t.id === teacherId);
      if (!ok) throw new ForbiddenException("Vous n'avez pas accès à cette classe");
    }

    const students = await this.studentRepo.find({
      where: { classGroup: { id: classGroupId } as any },
      order: { fullName: 'ASC' },
    });

    const grades = await this.gradeRepo.find({
      where: { evaluation: { id: evaluationId } as any },
    });

    const gradeMap = new Map<number, number>(
      grades.map(g => [g.student.id, g.score]),
    );

    return students.map(s => ({
      studentId: s.id,
      fullName: s.fullName,
      studentRef: s.studentRef ?? null,
      score: gradeMap.get(s.id) ?? null,
      maxScore: ev.maxScore,
      evaluationId: ev.id,
      subject: ev.subject, // eager
      trimester: ev.trimester,
    }));
  }

  // ✅ Upsert notes en bulk (rapide pour UI)
  async upsertGrades(evaluationId: number, dto: UpsertGradesDto, teacherId?: number) {
    const ev = await this.evalRepo.findOne({ where: { id: evaluationId } });
    if (!ev) throw new NotFoundException('Évaluation introuvable');

    // Filtrage teacher
    if (teacherId) {
      const classGroup = await this.classRepo.findOne({ where: { id: ev.classGroup.id }, relations: ['teachers'] });
      if (!classGroup) throw new NotFoundException('Classe introuvable');
      const ok = (classGroup.teachers || []).some(t => t.id === teacherId);
      if (!ok) throw new ForbiddenException("Vous n'avez pas accès à cette évaluation");
    }

    if (!dto.items?.length) return { saved: 0 };

    const studentIds = dto.items.map(i => i.studentId);
    const students = await this.studentRepo.find({ where: { id: In(studentIds) } });

    const studentMap = new Map(students.map(s => [s.id, s]));

    // Vérifier que tous existent et appartiennent à la classe de l'éval
    for (const it of dto.items) {
      const s = studentMap.get(it.studentId);
      if (!s) throw new NotFoundException(`Student introuvable: ${it.studentId}`);
      if (!s.classGroup || s.classGroup.id !== ev.classGroup.id) {
        throw new BadRequestException(`Student ${it.studentId} n'appartient pas à cette classe`);
      }
      if (it.score < 0 || it.score > ev.maxScore) {
        throw new BadRequestException(`Note invalide pour student ${it.studentId} (0..${ev.maxScore})`);
      }
    }

    // Récupérer notes existantes
    const existing = await this.gradeRepo.find({
      where: {
        evaluation: { id: evaluationId } as any,
        student: { id: In(studentIds) } as any,
      },
    });

    const existingMap = new Map<number, Grade>(existing.map(g => [g.student.id, g]));

    const toSave: Grade[] = [];

    for (const it of dto.items) {
      const s = studentMap.get(it.studentId)!;
      const found = existingMap.get(s.id);

      if (found) {
        found.score = it.score;
        toSave.push(found);
      } else {
        const g = this.gradeRepo.create({
          evaluation: ev,
          student: s,
          score: it.score,
        });
        toSave.push(g);
      }
    }

    await this.gradeRepo.save(toSave);
    return { saved: toSave.length };
  }

   async getStudentTrimesterReport(studentId: number, trimester: 1 | 2 | 3) {
    if (![1, 2, 3].includes(trimester)) {
      throw new BadRequestException('trimester must be 1, 2 or 3');
    }

    const student = await this.studentRepo.findOne({
      where: { id: studentId },
      relations: ['classGroup'],
    });
    if (!student) throw new NotFoundException('Student introuvable');

    const grades = await this.gradeRepo
      .createQueryBuilder('g')
      .leftJoinAndSelect('g.evaluation', 'e')
      .leftJoinAndSelect('e.subject', 's')
      .where('g.studentId = :studentId', { studentId })
      .andWhere('e.trimester = :trimester', { trimester })
      .getMany();

    type Acc = {
      subjectId: number;
      subjectName: string;
      subjectCoef: number;
      sumWeighted: number;  // somme(score normalisé sur 20 * coefEval)
      sumCoefEval: number;  // somme coefEval
      gradesCount: number;
    };

    const map = new Map<number, Acc>();

    for (const g of grades) {
      const e: any = g.evaluation;
      const s: any = e?.subject;
      if (!e || !s) continue;

      const subjectId = s.id;
      const subjectName = s.name ?? 'Matière';
      const subjectCoef = Number(s.coefficient ?? 1);

      const maxScore = Number(e.maxScore ?? 20);
      const coefEval = Number(e.coefficient ?? 1);

      // normalisation sur 20
      const normalized = maxScore ? (Number(g.score) / maxScore) * 20 : Number(g.score);

      const acc = map.get(subjectId) ?? {
        subjectId,
        subjectName,
        subjectCoef,
        sumWeighted: 0,
        sumCoefEval: 0,
        gradesCount: 0,
      };

      acc.sumWeighted += normalized * coefEval;
      acc.sumCoefEval += coefEval;
      acc.gradesCount += 1;
      map.set(subjectId, acc);
    }

    const subjects = Array.from(map.values())
      .map((x) => {
        const average = x.sumCoefEval > 0 ? x.sumWeighted / x.sumCoefEval : null;
        return {
          subjectId: x.subjectId,
          subject: x.subjectName,
          coefficient: x.subjectCoef,   // ✅ coef matière
          average,                      // ✅ sur 20
          count: x.gradesCount,
        };
      })
      .sort((a, b) => a.subject.localeCompare(b.subject));

    // ✅ moyenne générale pondérée coef matière
    const totalCoef = subjects.reduce((sum, s) => sum + (s.coefficient ?? 1), 0);
    const overall =
      totalCoef > 0
        ? subjects.reduce((sum, s) => sum + (Number(s.average ?? 0) * (s.coefficient ?? 1)), 0) / totalCoef
        : null;
    return {
      studentId: student.id,
      fullName: student.fullName,
      studentRef: student.studentRef ?? null,
      classGroupId: student.classGroup?.id ?? null,
      trimester,
      subjects,
      overall,
    };
  }
}
