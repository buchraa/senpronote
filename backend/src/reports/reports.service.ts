// src/reports/reports.service.ts
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Grade } from '../grades/entities/grade.entity';
import { Student } from '../students/entities/student.entity';

@Injectable()
export class ReportsService {
  constructor(
    @InjectRepository(Grade) private gradesRepo: Repository<Grade>,
    @InjectRepository(Student) private studentRepo: Repository<Student>,
  ) {}

  async getTrimesterReport(studentId: number, schoolYearId: number, trimester: number) {
    const student = await this.studentRepo.findOne({ where: { id: studentId }, relations: ['classGroup'] });
    if (!student) return null;

    const rows = await this.gradesRepo
      .createQueryBuilder('g')
      .leftJoin('g.assessment', 'a')
      .leftJoin('a.subject', 's')
      .where('g.studentId = :studentId', { studentId })
      .andWhere('a.schoolYearId = :schoolYearId', { schoolYearId })
      .andWhere('a.trimester = :trimester', { trimester })
      .select([
        's.id as "subjectId"',
        's.label as "subjectLabel"',
        'AVG(g.score) as "avgScore"',
      ])
      .groupBy('s.id')
      .addGroupBy('s.label')
      .orderBy('s.label', 'ASC')
      .getRawMany();

    const subjects = rows.map(r => ({
      subjectId: Number(r.subjectId),
      subjectLabel: r.subjectLabel,
      average: Number(r.avgScore),
    }));

    const overall =
      subjects.length ? subjects.reduce((sum, s) => sum + s.average, 0) / subjects.length : 0;

    return {
      studentId,
      studentName: student.fullName,
      classGroupId: student.classGroup?.id ?? null,
      trimester,
      schoolYearId,
      subjects,
      overallAverage: Number(overall.toFixed(2)),
    };
  }
}
