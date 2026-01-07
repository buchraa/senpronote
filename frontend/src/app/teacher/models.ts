export type EvaluationType = 'CONTROL' | 'EXAM' | 'HOMEWORK';

export type EvaluationLite = {
  id: number;
  title: string;
  type: EvaluationType;
  maxScore: number;
  coefficient: number;
  trimester: 1 | 2 | 3;
  date?: string;
  subject: SubjectLite;
};

export type StudentGradeRow = {
  studentId: number;
  fullName: string;
  studentRef?: string | null;
  score: number | null;
};

export type BulkSaveItem = {
  studentId: number;
  score: number | null;
};

export type BulkSavePayload = {
  grades: BulkSaveItem[];
};

// DTO création évaluation (à adapter à ton back si nécessaire)
export type CreateEvaluationDto = {
  classGroupId: number;
  subjectId: number;
  title: string;
  date?: string;
  schoolYearId: number;
  trimester: 1 | 2 | 3;
  type: EvaluationType;
  maxScore: number
  coefficient?: number | null; // si tu l’utilises
};

export type ClassGroupLite = { classGroupId: number; code: string; label?: string; level?: string };
export type SubjectLite = { id: number; name: string; code?: string; coefficient?: number };
export type ClassWithSubjects = { classGroups: ClassGroupLite; subjects: SubjectLite[] };