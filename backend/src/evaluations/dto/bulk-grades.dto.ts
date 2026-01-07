export class BulkGradesDto {
  evaluationId: number;
  grades: Array<{
    studentId: number;
    score: number | null;
    absent?: boolean;
    comment?: string;
  }>;
}