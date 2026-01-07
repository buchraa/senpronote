import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { BehaviorSubject, combineLatest, EMPTY, Subject, catchError, finalize, map, of, shareReplay, switchMap, tap } from 'rxjs';

import { TeacherGradesService } from '../teacher/teacher-grades.service';

// 👉 adapte vers TON service d'année active
import { AdminService } from '../admin/admin.service'; // ex: getActiveYear()

type Vm = {
  loading: boolean;
  error: string | null;
  items: EvaluationLite[];
  classesSubjects: ClassWithSubjects[];
  schoolYearId: number | null;
};

@Component({
  selector: 'app-teacher-evaluations',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './teacher-evaluations.html',
})
export class TeacherEvaluations {
  private api = inject(TeacherGradesService);
  private admin = inject(AdminService);
  private router = inject(Router);

  // selections
  schoolYearId: number | null = null;
  selectedClassGroupId: number | null = null;
  selectedSubjectId: number | null = null;

  // create form
  creating = false;
  createError: string | null = null;

  newEval = {
    title: '',
    type: 'CONTROL' as EvaluationType,
    maxScore: 20,
    trimester: 1 as 1 | 2 | 3,
  };

  private refresh$ = new BehaviorSubject<void>(undefined);
  private createClick$ = new Subject<void>();

  // année active
  activeYear$ = this.api.getSchoolYears().pipe(shareReplay(1)); // {id,label,isActive}

  // classes+subjects
  classesSubjectsState$ = this.activeYear$.pipe(
    tap((y) => (this.schoolYearId = y?.id ?? null)),
    switchMap((y) => {
      if (!y?.id) return of({ loading: false, error: 'Aucune année active', data: [] as ClassWithSubjects[] });
      return this.api.getMyClassesWithSubjects(y.id).pipe(
        map((data) => ({ loading: false, error: null as string | null, data })),
        catchError((e) =>
          of({ loading: false, error: e?.error?.message || 'Erreur chargement classes/matières', data: [] as ClassWithSubjects[] })
        ),
        startWith({ loading: true, error: null as string | null, data: [] as ClassWithSubjects[] })
      );
    }),
    shareReplay(1)
  );

  // helper: subjects list from selected class
  get subjectsForSelectedClass() {
    const cs = (this._lastClassesSubjects ?? []).find(x => x.classGroups.classGroupId === this.selectedClassGroupId);
    return cs?.subjects ?? [];
  }
  private _lastClassesSubjects: ClassWithSubjects[] | null = null;

  // evaluations list
  vm$ = combineLatest([this.refresh$, this.classesSubjectsState$]).pipe(
    switchMap(([_, csState]) => {
      this._lastClassesSubjects = csState.data;
      const schoolYearId = this.schoolYearId;

      if (!schoolYearId) {
        return of({ loading: false, error: 'Aucune année active', items: [], classesSubjects: csState.data, schoolYearId: null } as Vm);
      }

      if (!this.selectedClassGroupId || !this.selectedSubjectId) {
        return of({
          loading: false,
          error: csState.error,
          items: [],
          classesSubjects: csState.data,
          schoolYearId,
        } as Vm);
      }

      return this.api.listEvaluationsByclass(this.selectedClassGroupId, this.selectedSubjectId).pipe(
        map((items) => ({
          loading: false,
          error: null,
          items,
          classesSubjects: csState.data,
          schoolYearId,
        } as Vm)),
        catchError((e) =>
          of({
            loading: false,
            error: e?.error?.message || 'Erreur chargement évaluations',
            items: [],
            classesSubjects: csState.data,
            schoolYearId,
          } as Vm)
        ),
        // petit loading
        startWith({
          loading: true,
          error: null,
          items: [],
          classesSubjects: csState.data,
          schoolYearId,
        } as Vm)
      );
    }),
    shareReplay(1)
  );

  onClassChange() {
    // reset matière si pas dans la classe
    const subjects = this.subjectsForSelectedClass;
    if (subjects.length && !subjects.some(s => s.id === this.selectedSubjectId)) {
      this.selectedSubjectId = null;
    }
    this.refresh$.next();
  }

  onSubjectChange() {
    this.refresh$.next();
  }

  refresh() {
    this.refresh$.next();
  }

  openGrades(evaluationId: number) {
    this.router.navigate(['/teacher/evaluations', evaluationId, 'grades']);
  }

  createEvaluation() {
    this.createError = null;
    if (!this.schoolYearId) return;

    if (!this.selectedClassGroupId || !this.selectedSubjectId) {
      this.createError = 'Choisis une classe et une matière.';
      return;
    }
    if (!this.newEval.title.trim()) {
      this.createError = 'Titre obligatoire.';
      return;
    }

    this.creating = true;

    this.api.createEvaluation({
      schoolYearId: this.schoolYearId,
      classGroupId: this.selectedClassGroupId,
      subjectId: this.selectedSubjectId,
      title: this.newEval.title.trim(),
      type: this.newEval.type,
      maxScore: Number(this.newEval.maxScore || 20),
      trimester: this.newEval.trimester,
    }).pipe(
      finalize(() => (this.creating = false)),
      catchError((e) => {
        this.createError = e?.error?.message || 'Erreur création évaluation';
        return EMPTY;
      })
    ).subscribe(() => {
      this.newEval.title = '';
      this.refresh$.next();
    });
  }
}

// ⚠️ startWith import
import { startWith } from 'rxjs';import { EvaluationLite, ClassWithSubjects, EvaluationType } from '../teacher/models';

