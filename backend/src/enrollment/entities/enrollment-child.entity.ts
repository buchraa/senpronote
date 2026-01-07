import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, Index  } from 'typeorm';
import { EnrollmentRequest } from './enrollment-request.entity';
import { Student } from '../../students/entities/student.entity';
import { ClassGroup } from 'src/classes/entities/class-group.entity';

export enum TargetLevel {
  PRIMARY = 'PRIMARY',
  COLLEGE = 'COLLEGE',
  LYCEE = 'LYCEE',
}

export enum TargetCode {
  // Primaire
  CI = 'CI',
  CP = 'CP',
  CE1 = 'CE1',
  CE2 = 'CE2',
  CM1 = 'CM1',
  CM2 = 'CM2',

  // Collège
  SIXIEME = 'SIXIEME',
  CINQUIEME = 'CINQUIEME',
  QUATRIEME = 'QUATRIEME',
  TROISIEME = 'TROISIEME',

  // Lycée
  SECONDE = 'SECONDE',
  PREMIERE = 'PREMIERE',
  TERMINALE = 'TERMINALE',
}


@Entity()
export class EnrollmentChild {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => EnrollmentRequest, r => r.children)
  enrollmentRequest: EnrollmentRequest;

  @ManyToOne(() => Student, { nullable: true })
  existingStudent?: Student; // si réinscription

  // ✅ colonne FK explicite (plus simple à update)
  @Column({ nullable: true })
  targetClassGroupId?: number;


@ManyToOne(() => ClassGroup, { nullable: true })
  @JoinColumn({ name: 'targetClassGroupId' })
  targetClassGroup?: ClassGroup;

  // Pour les nouveaux enfants
  @Column({ nullable: true })
  tempFirstName: string;

  @Column({ nullable: true })
  tempLastName: string;

  @Column({ nullable: true })
  birthDate: string;

  @Column({ nullable: true })
  desiredLevel: string;

  @Column({ nullable: true })
  notes: string;
  
}
