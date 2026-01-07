import { SchoolYear } from 'src/schoolYear/entities/school-year.entity';
import { Entity, PrimaryGeneratedColumn, Column, Index, ManyToOne } from 'typeorm';

@Entity()
@Index(['startDate', 'endDate'])
export class Term {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  name: string; // "T1", "T2", "T3"

  @Column({ type: 'date' })
  startDate: string;

  @Column({ type: 'date' })
  endDate: string;

  @ManyToOne(() => SchoolYear, { nullable: true })
  schoolYear?: SchoolYear;
}
