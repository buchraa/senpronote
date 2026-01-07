// src/teaching/entities/teaching-assignment.entity.ts
import { Entity, PrimaryGeneratedColumn, ManyToOne, Unique, Index, CreateDateColumn } from 'typeorm';
import { ClassGroup } from '../../classes/entities/class-group.entity';
import { Teacher } from '../../teachers/entities/teacher.entity';
import { Subject } from '../../subjects/entities/subject.entity';
import { SchoolYear } from '../../schoolYear/entities/school-year.entity';

@Entity()
@Unique('uq_assignment', ['classGroup', 'teacher', 'subject', 'schoolYear'])
@Index(['classGroup'])
@Index(['teacher'])
@Index(['subject'])
export class TeachingAssignment {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => ClassGroup, { eager: true, onDelete: 'CASCADE' })
  classGroup: ClassGroup;

  @ManyToOne(() => Teacher, { eager: true, onDelete: 'CASCADE' })
  teacher: Teacher;

  @ManyToOne(() => Subject, { eager: true, onDelete: 'CASCADE' })
  subject: Subject;

  // si tu veux figer l’affectation par année
  @ManyToOne(() => SchoolYear, { eager: true, nullable: true, onDelete: 'CASCADE' })
  schoolYear?: SchoolYear;

  @CreateDateColumn()
  createdAt: Date;
}
