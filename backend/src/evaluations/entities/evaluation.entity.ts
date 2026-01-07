import { ClassGroup } from 'src/classes/entities/class-group.entity';
import { SchoolYear } from 'src/schoolYear/entities/school-year.entity';
import { Subject } from 'src/subjects/entities/subject.entity';
import { Teacher } from 'src/teachers/entities/teacher.entity';
import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, CreateDateColumn, Index } from 'typeorm';

export type EvaluationType = 'CONTROL' | 'EXAM' | 'HOMEWORK';

@Entity()
@Index('idx_eval_class_trimester', ['classGroup', 'trimester'])
export class Evaluation {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => Subject, { eager: true, onDelete: 'RESTRICT' })
  subject: Subject;

  @ManyToOne(() => ClassGroup, { eager: true, onDelete: 'CASCADE' })
  classGroup: ClassGroup;

  @ManyToOne(() => SchoolYear, { eager: true, onDelete: 'RESTRICT' })
  schoolYear: SchoolYear;

  @Column()
  title: string; // "Devoir 1", "Contrôle", ...

  @Column({ type: 'varchar' })
  type: EvaluationType;

  @Column({ type: 'float', default: 20 })
  maxScore: number;

  @Column({ type: 'int' })
  trimester: 1 | 2 | 3;

  @CreateDateColumn()
  createdAt: Date;

  @ManyToOne(() => Teacher, { nullable: true, eager: true })
  teacher?: Teacher;

  @Column({ type: 'date' })
  date: string;

  @Column({ type: 'float', default: 1 })
  coefficient: number;

  @Column({ type: 'int' })
  teacherId: number;
}
