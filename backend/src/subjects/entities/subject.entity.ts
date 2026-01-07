import { SchoolYear } from 'src/schoolYear/entities/school-year.entity';
import { Teacher } from 'src/teachers/entities/teacher.entity';
import { Entity, PrimaryGeneratedColumn, Column, Index, ManyToOne, ManyToMany } from 'typeorm';

@Entity()
export class Subject {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  @Index()
  name: string;

  @Column({ nullable: true })
  code?: string;

  @Column({ type: 'float', default: 1 })
  coefficient: number;

  @Column({ default: true })
  isActive: boolean;

  @ManyToOne(() => SchoolYear, { eager: true, onDelete: 'CASCADE' })
  schoolYear: SchoolYear;

   @ManyToMany(() => Teacher, (t) => t.subjects)
  teachers: Teacher[];
}