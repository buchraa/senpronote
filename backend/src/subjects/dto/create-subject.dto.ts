export class CreateSubjectDto {
  name: string;
  code?: string;
  coefficient?: number;
  schoolYearId: number;
}