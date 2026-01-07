import {
  BadRequestException,
    ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In, DataSource } from 'typeorm';
import { Teacher } from './entities/teacher.entity';
import { CreateTeacherDto } from './dto/create-teacher.dto';
import { UpdateTeacherDto } from './dto/update-teacher.dto';
import { Subject } from '../subjects/entities/subject.entity';
import { ClassGroup } from '../classes/entities/class-group.entity';
import { Evaluation } from 'src/evaluations/entities/evaluation.entity';
import { Grade } from 'src/grades/entities/grade.entity';
import { Student } from 'src/students/entities/student.entity';
import { BulkSaveGradesDto } from './dto/teacher-grades.dto';
import { SchoolYear } from 'src/schoolYear/entities/school-year.entity';
import { TeachingAssignment } from './entities/teaching-assignment.entity';
import { RemoveAssignmentDto } from './dto/remove-assignment.dto';

@Injectable()
export class TeachersService {
  constructor(
    @InjectRepository(Teacher)
    private readonly teachersRepo: Repository<Teacher>,
    @InjectRepository(Subject)
    private readonly subjectsRepo: Repository<Subject>,
    @InjectRepository(ClassGroup)
    private readonly classGroupsRepo: Repository<ClassGroup>,
        @InjectRepository(Evaluation) private evalRepo: Repository<Evaluation>,
    @InjectRepository(Grade) private gradeRepo: Repository<Grade>,
    @InjectRepository(Student) private studentRepo: Repository<Student>,
     @InjectRepository(SchoolYear) private schoolYearRepo: Repository<SchoolYear>,
     @InjectRepository(TeachingAssignment) private repo: Repository<TeachingAssignment>,
     private readonly dataSource: DataSource,
  ) {}

  async findAll(): Promise<Teacher[]> {
    return this.teachersRepo.find();
  }

  async findOne(id: number): Promise<Teacher> {
    const teacher = await this.teachersRepo.findOne({ where: { id } });
    if (!teacher) {
      throw new NotFoundException(`Teacher #${id} not found`);
    }
    return teacher;
  }

private async loadSubjects(ids?: number[]): Promise<Subject[]> {
  if (!ids || ids.length === 0) return [];
  return this.subjectsRepo.find({ where: { id: In(ids) } });
}

private async loadClassGroups(ids?: number[]): Promise<ClassGroup[]> {
  if (!ids || ids.length === 0) return [];
  return this.classGroupsRepo.find({ where: { id: In(ids) } });
}


  async create(dto: CreateTeacherDto): Promise<Teacher> {
    const subjects = await this.loadSubjects(dto.subjectIds);
    const groups = await this.loadClassGroups(dto.classGroupIds);

    const teacher = this.teachersRepo.create({
      fullName: dto.fullName,
      email: dto.email,
      phone: dto.phone,
      subjects,
      classGroups: groups,
    });

    return this.teachersRepo.save(teacher);
  }

// src/teachers/teachers.service.ts
async update(id: number, dto: UpdateTeacherDto): Promise<Teacher> {
  const teacher = await this.findOne(id);

  if (dto.fullName !== undefined) teacher.fullName = dto.fullName;
  if (dto.email !== undefined) teacher.email = dto.email;
  if (dto.phone !== undefined) teacher.phone = dto.phone;

  if (dto.subjectIds !== undefined) {
    const subjects = await this.loadSubjects(dto.subjectIds);
    teacher.subjects = subjects;
  }

  if (dto.classGroupIds !== undefined) {
    const groups = await this.loadClassGroups(dto.classGroupIds);
    teacher.classGroups = groups;
  }

  return this.teachersRepo.save(teacher);
}


  async remove(id: number): Promise<void> {
    const teacher = await this.findOne(id);
    await this.teachersRepo.remove(teacher);
  }

  async findByIdWithRelations(id: number): Promise<Teacher> {
  const teacher = await this.teachersRepo.findOne({
    where: { id },
    relations: ['subjects', 'classGroups', 'classGroups.students'],
  });

  if (!teacher) {
    throw new NotFoundException(`Teacher #${id} not found`);
  }

  return teacher;
}

async getMyTeacherDashboard(teacherId: number) {
  if (!teacherId) throw new ForbiddenException('No teacher profile');

  const classes = await this.classGroupsRepo.find({
    where: { teachers: { id: teacherId } } as any,
    relations: ['students', 'teachers'],
    order: { code: 'ASC' } as any,
  });

  return {
    teacherId,
    classes: classes.map(c => ({
      id: c.id,
      code: c.code,
      label: c.label,
      level: c.level,
      studentsCount: c.students?.length ?? 0,
    })),
  };
}

async getMyClassDetail(teacherId: number, classId: number) {
  const group = await this.classGroupsRepo.findOne({
    where: { id: classId },
    relations: ['teachers', 'students'],
  });
  if (!group) throw new NotFoundException('Class not found');

  const ok = group.teachers?.some(t => t.id === teacherId);
  if (!ok) throw new ForbiddenException('Not your class');

  return {
    id: group.id,
    code: group.code,
    label: group.label,
    level: group.level,
    students: (group.students ?? []).map(s => ({
      id: s.id,
      fullName: s.fullName,
      studentRef: s.studentRef,
    })),
  };
}

async getTeacherClasses(teacherId: number) {
    const t = await this.teachersRepo.findOne({
      where: { id: teacherId },
      relations: ['classGroups'], // doit exister dans Teacher entity
    });
    return t?.classGroups ?? [];
  }

  async getTeacherSubjects(teacherId: number) {
    const t = await this.teachersRepo.findOne({
      where: { id: teacherId },
      relations: ['subjects'], // doit exister dans Teacher entity
    });
    return t?.subjects ?? [];
  }

  // ⚠️ adapte si ton token donne directement teacherId
  private async getTeacherIdFromRequest(req: any): Promise<number> {
    // exemple: req.user = { id, role, teacherId? }
    const teacherId = req.user?.teacherId;
    if (teacherId) return teacherId;

    // ou si ton user a le même id que teacher (pas idéal)
    // return req.user?.id;

    throw new ForbiddenException('No teacher profile');
  }

  private async ensureTeacherHasClassAndSubject(teacherId: number, classGroupId: number, subjectId?: number) {
    const teacher = await this.teachersRepo.findOne({
      where: { id: teacherId },
      relations: ['classGroups', 'subjects'],
    });
    if (!teacher) throw new NotFoundException('Teacher not found');

    const hasClass = teacher.classGroups?.some((c) => c.id === classGroupId);
    if (!hasClass) throw new ForbiddenException('Teacher not allowed for this class');

    if (subjectId) {
      const hasSubject = teacher.subjects?.some((s) => s.id === subjectId);
      if (!hasSubject) throw new ForbiddenException('Teacher not allowed for this subject');
    }
  }

  // 1) Liste évaluations (par classe + matière) et filtrage teacher
  async listEvaluationsForMe(req: any, classGroupId: number, subjectId: number, trimester: number) {
    const teacherId = await this.getTeacherIdFromRequest(req);
    await this.ensureTeacherHasClassAndSubject(teacherId, classGroupId, subjectId);

    return this.evalRepo.find({
      where: {
        classGroup: { id: classGroupId },
        subject: { id: subjectId },
        teacher: { id: teacherId }, // important si tu as teacher dans Evaluation
        trimester: trimester,  
      } as any,
      order: { date: 'DESC' as any, id: 'DESC' as any },
    });
  }

  // 2) Elèves d'une classe + note pour une éval (format “table UI”)
  async getEvaluationGrades(req: any, evaluationId: number) {
    const teacherId = await this.getTeacherIdFromRequest(req);

    const evaluation = await this.evalRepo.findOne({
      where: { id: evaluationId } as any,
      relations: ['classGroup', 'subject', 'teacher'],
    });
    if (!evaluation) throw new NotFoundException('Evaluation not found');

    // sécurité teacher
    if (evaluation.teacher?.id && evaluation.teacher.id !== teacherId) {
      throw new ForbiddenException('Not your evaluation');
    }
    await this.ensureTeacherHasClassAndSubject(teacherId, evaluation.classGroup.id, evaluation.subject.id);

    const students = await this.studentRepo.find({
      where: { classGroup: { id: evaluation.classGroup.id } } as any,
      order: { fullName: 'ASC' as any },
    });

    const grades = await this.gradeRepo.find({
      where: { evaluation: { id: evaluationId } } as any,
      relations: ['student'],
    });

    const gradeByStudentId = new Map<number, Grade>();
    for (const g of grades) gradeByStudentId.set(g.student.id, g);

    return students.map((s) => {
      const g = gradeByStudentId.get(s.id);
      return {
        studentId: s.id,
        fullName: s.fullName,
        studentRef: s.studentRef ?? null,
        score: g?.score ?? null,
        coefficient: (g as any)?.coefficient ?? null, // si tu ajoutes coefficient dans Grade
      };
    });
  }
/**
 * 
 * @param req 
 * @param evaluationId 
 * @param dto 
 * @returns 
 */
  // 3) Bulk save grades (rapide)
  async bulkSaveGrades(req: any, evaluationId: number, dto: BulkSaveGradesDto) {
    const teacherId = await this.getTeacherIdFromRequest(req);

    const evaluation = await this.evalRepo.findOne({
      where: { id: evaluationId } as any,
      relations: ['classGroup', 'subject', 'teacher'],
    });
    if (!evaluation) throw new NotFoundException('Evaluation not found');

    if (evaluation.teacher?.id && evaluation.teacher.id !== teacherId) {
      throw new ForbiddenException('Not your evaluation');
    }
    await this.ensureTeacherHasClassAndSubject(teacherId, evaluation.classGroup.id, evaluation.subject.id);

    const ids = dto.grades.map((i) => i.studentId);
    const students = await this.studentRepo.find({ where: { id: In(ids) } as any });
    const studentsMap = new Map(students.map((s) => [s.id, s]));

    // sécurise: tous les élèves doivent être dans la classe
    /*const bad = students.filter( (s) => (s as any).classGroupId !== evaluation.classGroup.id && s.classGroup?.id !== evaluation.classGroup.id);
    if (bad.length) throw new ForbiddenException('Some students are not in this class');*/

    // récupère grades existants
    const existing = await this.gradeRepo.find({
      where: { evaluation: { id: evaluationId } as any, student: { id: In(ids) } as any } as any,
      relations: ['student', 'evaluation'],
    });

    const existingMap = new Map<number, Grade>();
    for (const g of existing) existingMap.set(g.student.id, g);

    const toSave: Partial<Grade>[] = [];

    for (const item of dto.grades) {
      const student = studentsMap.get(item.studentId);
      const maxScore = evaluation.maxScore ?? 20;
      if (item.score !== null && item.score !== undefined) {
        if (item.score < 0 || item.score > maxScore) {
          throw new BadRequestException(`La note de l'étudiant ${item.studentId} ne peut pas dépasser ${maxScore}`);
        }
      }
      if (!student) continue;

      let g = existingMap.get(student.id);
      if (!g) {
        g = this.gradeRepo.create({
          student,
          evaluation,
          score: item.score ?? 0,
 
        });
      } else {
        g.score = item.score ?? 0;
      }
      toSave.push(g);
    }

    await this.gradeRepo.save(toSave);
    return { updated: toSave.length };
  }

  // 4) Bulletin MVP (classe + term)
  // Ici je laisse "termId" car tu l'as dans Angular, mais si tu utilises "trimester: 1|2|3", on peut adapter.
  async getClassReportCards(req: any, classGroupId: number, termId:  1 | 2 | 3) {
        if (![1, 2, 3].includes(termId)) {
          throw new BadRequestException('trimester must be 1, 2 or 3');
        }
    const teacherId = await this.getTeacherIdFromRequest(req);
    await this.ensureTeacherHasClassAndSubject(teacherId, classGroupId);

    // charge les élèves
    const students = await this.studentRepo.find({
      where: { classGroup: { id: classGroupId } } as any,
      order: { fullName: 'ASC' as any },
    });

    // ⚠️ adapte ce filtre selon ton modèle:
    // - soit evaluation.trimester = 1|2|3
    // - soit evaluation.term.id = termId
    const grades = await this.gradeRepo
      .createQueryBuilder('g')
      .leftJoinAndSelect('g.student', 'student')
      .leftJoinAndSelect('g.evaluation', 'e')
      .leftJoinAndSelect('e.subject', 's')
      .where('e.classGroupId = :classGroupId', { classGroupId })
      .andWhere('e.trimester = :termId', { termId }) // <- si tu utilises trimester
      .getMany();

    // calc par élève -> par matière (moyenne pondérée si coefficient dans Grade)
    const byStudent = new Map<number, any>();

    for (const st of students) {
      byStudent.set(st.id, { studentId: st.id, fullName: st.fullName, studentRef: st.studentRef ?? null, subjects: [], overall: null });
    }

    const buckets = new Map<string, { sum: number; w: number; subjectName: string }>();

    // buckets key: `${studentId}|${subjectName}`
    for (const g of grades) {
      const st = g.student;
      const subjectName = g.evaluation?.subject?.name ?? 'Matière';
      const coef = (g as any).coefficient ?? 1;

      if (g.score === null || g.score === undefined) continue;

      const key = `${st.id}|${subjectName}`;
      const b = buckets.get(key) ?? { sum: 0, w: 0, subjectName };
      b.sum += g.score * coef;
      b.w += coef;
      buckets.set(key, b);
    }

    // injecte dans chaque élève
    for (const [key, b] of buckets.entries()) {
      const [studentIdStr] = key.split('|');
      const studentId = Number(studentIdStr);
      const row = byStudent.get(studentId);
      if (!row) continue;
      row.subjects.push({
        subject: b.subjectName,
        average: b.w ? b.sum / b.w : null,
      });
    }

    // moyenne générale = moyenne des matières (simple)
    for (const row of byStudent.values()) {
      if (!row.subjects.length) {
        row.overall = null;
        continue;
      }
      row.overall = row.subjects.reduce((a: number, s: any) => a + (s.average ?? 0), 0) / row.subjects.length;
    }

    return Array.from(byStudent.values());
  }

  async assignSubjectsToTeacherInClass(
  classGroupId: number,
  dto: { teacherId: number; subjectIds: number[]; schoolYearId?: number },
) {
  return this.dataSource.transaction(async (manager) => {
    const subjectsRepo = manager.getRepository(Subject);
    const teacherRepo = manager.getRepository(Teacher);
    const assignmentRepo = manager.getRepository(TeachingAssignment);
    const classRepo = manager.getRepository(ClassGroup);
    const yearRepo = manager.getRepository(SchoolYear);

    const subjectIds = Array.from(new Set(dto.subjectIds ?? []));
    if (!subjectIds.length) throw new BadRequestException('Aucune matière fournie.');

    const group = await classRepo.findOne({ where: { id: classGroupId } });
    if (!group) throw new BadRequestException('Classe introuvable');

    const teacher = await teacherRepo.findOne({
      where: { id: dto.teacherId },
      relations: ['subjects'], // IMPORTANT pour update teacher_subject
    });
    if (!teacher) throw new BadRequestException('Prof introuvable');

    const subjects = await subjectsRepo.find({ where: { id: In(subjectIds) } });
    if (subjects.length !== subjectIds.length) {
      throw new BadRequestException('Une ou plusieurs matières sont introuvables.');
    }

    const schoolYear = dto.schoolYearId
      ? await yearRepo.findOne({ where: { id: dto.schoolYearId } })
      : null;

    // 1) Persister TeachingAssignment (par classe + prof + matière + année)
    const existing = await assignmentRepo.find({
      where: {
        classGroup: { id: classGroupId },
        teacher: { id: dto.teacherId },
        subject: { id: In(subjectIds) },
        ...(schoolYear ? { schoolYear: { id: schoolYear.id } } : {}),
      } as any,
      relations: ['subject', 'schoolYear'],
    });

    const existingKey = new Set(
      existing.map((a) => `${a.subject.id}:${a.schoolYear?.id ?? 'null'}`),
    );

    const toCreate = subjects
      .filter((s) => !existingKey.has(`${s.id}:${schoolYear?.id ?? 'null'}`))
      .map((subject) =>
        assignmentRepo.create({
          classGroup: group,
          teacher,
          subject,
          schoolYear: schoolYear ?? undefined,
        }),
      );

    if (toCreate.length) await assignmentRepo.save(toCreate);

    // 2) Mettre à jour teacher_subject (global)
    const currentIds = new Set((teacher.subjects ?? []).map((s) => s.id));
    const toAdd = subjects.filter((s) => !currentIds.has(s.id));
    if (toAdd.length) {
      teacher.subjects = [...(teacher.subjects ?? []), ...toAdd];
      await teacherRepo.save(teacher); // <-- c’est ça qui remplit teacher_subject
    }

    return {
      createdAssignments: toCreate.length,
      teacherSubjectsUpdated: toAdd.length,
    };
  });
}

  async removeAssignmentForClass(classGroupId: number, dto: RemoveAssignmentDto) {
    const qb = this.repo
      .createQueryBuilder('a')
      .where('a.classGroupId = :classGroupId', { classGroupId })
      .andWhere('a.teacherId = :teacherId', { teacherId: dto.teacherId })
      .andWhere('a.subjectId = :subjectId', { subjectId: dto.subjectId });

    if (dto.schoolYearId) qb.andWhere('a.schoolYearId = :sy', { sy: dto.schoolYearId });

    const toDelete = await qb.getMany();
    if (!toDelete.length) return this.listAssignmentsForClass(classGroupId, dto.schoolYearId);

    await this.repo.remove(toDelete);
    return this.listAssignmentsForClass(classGroupId, dto.schoolYearId);
  }

  async listAssignmentsForClass(classGroupId: number, schoolYearId?: number) {
    const qb = this.repo
      .createQueryBuilder('a')
      .leftJoinAndSelect('a.teacher', 'teacher')
      .leftJoinAndSelect('a.subject', 'subject')
      .leftJoinAndSelect('a.classGroup', 'classGroup')
      .leftJoinAndSelect('a.schoolYear', 'schoolYear')
      .where('classGroup.id = :id', { id: classGroupId });

    if (schoolYearId) qb.andWhere('schoolYear.id = :sy', { sy: schoolYearId });

    const rows = await qb.getMany();

    // format facile pour le front
    const grouped: Record<number, { teacherId: number; teacherName: string; subjects: { id: number; name: string }[] }> = {};

    for (const r of rows) {
      const tId = r.teacher.id;
      if (!grouped[tId]) grouped[tId] = { teacherId: tId, teacherName: r.teacher.fullName, subjects: [] };
      grouped[tId].subjects.push({ id: r.subject.id, name: r.subject.name });
    }

    return Object.values(grouped);
  }

  // BONUS: filtrage teacher => ses classes + ses matières
  async listMyAssignments(teacherId: number, schoolYearId?: number) {
    const qb = this.repo
      .createQueryBuilder('a')
      .leftJoinAndSelect('a.classGroup', 'classGroup')
      .leftJoinAndSelect('a.subject', 'subject')
      .leftJoinAndSelect('a.schoolYear', 'schoolYear')
      .where('a.teacherId = :t', { t: teacherId });

    if (schoolYearId) qb.andWhere('a.schoolYearId = :sy', { sy: schoolYearId });

    return qb.getMany();
  }


  async getMyClassesWithSubjects(req: any, schoolYearId?: number) {
    const teacherId = await this.getTeacherIdFromRequest(req);

    const qb = this.repo
      .createQueryBuilder('a')
      .leftJoinAndSelect('a.classGroup', 'cg')
      .leftJoinAndSelect('a.subject', 's')
      .where('a.teacherId = :teacherId', { teacherId });

    if (schoolYearId) {
      qb.andWhere('a.schoolYearId = :schoolYearId', { schoolYearId });
    }

    // IMPORTANT : pour avoir cg.* + s.* dans la même requête
    const rows = await qb.getMany();

    // group by class
    const byClass = new Map<number, any>();

    for (const r of rows) {
      const cg = r.classGroup;
      const s = r.subject;

      if (!cg || !s) continue;

      if (!byClass.has(cg.id)) {
        byClass.set(cg.id, {
          classGroups:{
          classGroupId: cg.id,
          code: cg.code,
          label: cg.label,
          level: cg.level,
          },
         
          subjects: [],
        });
      }

      const item = byClass.get(cg.id);

      // éviter doublons matières
      if (!item.subjects.some((x: any) => x.id === s.id)) {
        item.subjects.push({
          id: s.id,
          name: s.name,
          code: s.code,
          coefficient: s.coefficient,
        });
      }
    }

    // tri optionnel
    const result = Array.from(byClass.values());
    result.forEach((c) => c.subjects.sort((a: any, b: any) => (a.name || '').localeCompare(b.name || '')));
    result.sort((a, b) => (a.code || '').localeCompare(b.code || ''));

    return result;
  }
}
