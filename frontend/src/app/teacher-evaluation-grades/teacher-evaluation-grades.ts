import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { BehaviorSubject, catchError, combineLatest, debounceTime, distinctUntilChanged, map, of, shareReplay, startWith, switchMap, tap } from 'rxjs';
import { TeacherGradesService, StudentGradeRow } from '../teacher/teacher-grades.service';

type Vm = {
  loading: boolean;
  error: string | null;
  evaluationId: number;
  rows: StudentGradeRow[];
  filtered: StudentGradeRow[];
  saving: boolean;
  saveOk: boolean;
  saveError: string | null;
};

@Component({
  selector: 'app-teacher-evaluation-grades',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule],
  templateUrl: './teacher-evaluation-grades.html',
})
export class TeacherEvaluationGrades {
  private api = inject(TeacherGradesService);
  private route = inject(ActivatedRoute);

  private refresh$ = new BehaviorSubject<void>(undefined);
  private saving$ = new BehaviorSubject<boolean>(false);
  private saveOk$ = new BehaviorSubject<boolean>(false);
  private saveError$ = new BehaviorSubject<string | null>(null);

  // search UI
  search = '';
  private search$ = new BehaviorSubject<string>('');
  setSearch(v: string) {
    this.search = v;
    this.search$.next(v);
  }

  evaluationId$ = this.route.paramMap.pipe(
    map((p) => Number(p.get('id'))),
    shareReplay(1)
  );

  rowsState$ = combineLatest([this.evaluationId$, this.refresh$]).pipe(
    switchMap(([id]) =>
      this.api.getEvaluationGrades(id).pipe(
        map((rows) => ({ loading: false, rows, error: null as string | null })),
        startWith({ loading: true, rows: [] as StudentGradeRow[], error: null as string | null }),
        catchError((e) =>
          of({ loading: false, rows: [] as StudentGradeRow[], error: e?.error?.message || 'Erreur chargement notes' })
        )
      )
    ),
    shareReplay(1)
  );

  filtered$ = combineLatest([this.rowsState$, this.search$.pipe(debounceTime(150), distinctUntilChanged())]).pipe(
    map(([st, q]) => {
      const query = q.trim().toLowerCase();
      if (!query) return st.rows;
      return st.rows.filter((r) => {
        const text = `${r.fullName} ${r.studentRef ?? ''}`.toLowerCase();
        return text.includes(query);
      });
    }),
    shareReplay(1)
  );

  vm$ = combineLatest([this.evaluationId$, this.rowsState$, this.filtered$, this.saving$, this.saveOk$, this.saveError$]).pipe(
    map(([evaluationId, st, filtered, saving, saveOk, saveError]) => ({
      evaluationId,
      loading: st.loading,
      error: st.error,
      rows: st.rows,
      filtered,
      saving,
      saveOk,
      saveError,
    }) satisfies Vm),
    shareReplay(1)
  );

  // ⬇️ Saisie rapide : on modifie directement la row.value (ngModel)
  // et on sauvegarde tout en bulk
  saveAll(currentRows: StudentGradeRow[], evaluationId: number) {
    this.saveOk$.next(false);
    this.saveError$.next(null);
    this.saving$.next(true);

    const payload = {
      grades: currentRows.map((r) => ({
        studentId: r.studentId,
        score: r.score === null || r.score === undefined || r.score === ('' as any) ? null : Number(r.score),
      })),
    };

    this.api.bulkSaveGrades(evaluationId, payload).pipe(
      tap(() => {
        //console.log(payload);
     
        this.saving$.next(false);
        this.saveOk$.next(true);
        this.refresh$.next();
      }),
      catchError((e) => {
        this.saving$.next(false);
        this.saveError$.next(e?.error?.message || 'Erreur sauvegarde');
        return of(null);
      })
    ).subscribe();
  }

  refresh() {
    this.refresh$.next();
  }

  trackByStudentId = (_: number, r: StudentGradeRow) => r.studentId;
}
