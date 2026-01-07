import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { BulkSaveItem, BulkSavePayload, ClassWithSubjects, CreateEvaluationDto, EvaluationLite } from './models';
import { SchoolYear } from './teacher.service';

// ⚠️ adapte selon ton projet (environment / config)

export type ClassGroupLite = { id: number; label: string; level?: string };
export type SubjectLite = { id: number; name: string };


export type StudentGradeRow = {
  studentId: number;
  studentRef?: string;
  fullName: string;
  score: number | null; // null = pas encore noté
};



export type ReportCardRow = {
  studentId: number;
  fullName: string;
  studentRef?: string;
  subjects: Array<{ subjectId: number; subject: string; average: number | null }>;
  overall: number | null;
};

@Injectable({ providedIn: 'root' })
export class TeacherGradesService {
      private readonly API_URL = environment.apiUrl;

  private http = inject(HttpClient);
      getSchoolYears() {

        return this.http.get<SchoolYear>(`${this.API_URL}/teachers/school-year/active`);
      }
    

  getMyClasses(): Observable<ClassGroupLite[]> {
    return this.http.get<ClassGroupLite[]>(`${this.API_URL}/teacher-scope/me/classes`);
  }

  getMySubjects(): Observable<SubjectLite[]> {
    return this.http.get<SubjectLite[]>(`${this.API_URL}/teacher-scope/me/subjects`);
  }

  listEvaluations(classGroupId: number, subjectId: number, trimester: number): Observable<EvaluationLite[]> {
    return this.http.get<EvaluationLite[]>(
      `${this.API_URL}/teacher-scope/me/evaluations?classGroupId=${classGroupId}&subjectId=${subjectId}&trimester=${trimester}`
    );
  }

    listEvaluationsByclass(classGroupId: number, subjectId: number): Observable<EvaluationLite[]> {
    return this.http.get<EvaluationLite[]>(
      `${this.API_URL}/teacher-scope/me/evaluations?classGroupId=${classGroupId}&subjectId=${subjectId}`
    );
  }

  getEvaluationGrades(evaluationId: number): Observable<StudentGradeRow[]> {
    return this.http.get<StudentGradeRow[]>(`${this.API_URL}/teacher-scope/evaluations/${evaluationId}/grades`);
  }

  bulkSaveGrades(evaluationId: number, payload: BulkSavePayload): Observable<{ updated: number }> {
    return this.http.put<{ updated: number }>(
      `${this.API_URL}/teacher-scope/evaluations/${evaluationId}/grades/bulk`,
      payload
    );
  }

  getReportCards(classGroupId: number, termId: 1 | 2 | 3): Observable<ReportCardRow[]> {
    return this.http.get<ReportCardRow[]>(
      `${this.API_URL}/teacher-scope/report-cards?classGroupId=${classGroupId}&termId=${termId}`
    );
  }
  
  createEvaluation(dto: CreateEvaluationDto): Observable<EvaluationLite> {
    return this.http.post<EvaluationLite>(`${this.API_URL}/evaluations`, dto);
  }

    // 1) Classes + matières du prof (filtré par année)
  getMyClassesWithSubjects(schoolYearId: number): Observable<ClassWithSubjects[]> {
    return this.http.get<ClassWithSubjects[]>(
      `${this.API_URL}/teacher-scope/me/classes-subjects`,
      { params: { schoolYearId } as any }
    );
  }
  
}
