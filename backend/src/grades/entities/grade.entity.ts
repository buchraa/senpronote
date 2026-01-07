import { Entity, PrimaryGeneratedColumn, ManyToOne, Column, CreateDateColumn, Index } from 'typeorm';
import { Student } from '../../students/entities/student.entity';
import { Evaluation } from '../../evaluations/entities/evaluation.entity';

@Entity()
@Index('ux_grade_student_eval', ['student', 'evaluation'], { unique: true }) // évite doublons
export class Grade {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => Student, { eager: true, onDelete: 'CASCADE' })
  student: Student;

  @ManyToOne(() => Evaluation, { eager: true, onDelete: 'CASCADE' })
  evaluation: Evaluation;

  @Column({ type: 'float' })
  score: number;

  @CreateDateColumn()
  createdAt: Date;


}
