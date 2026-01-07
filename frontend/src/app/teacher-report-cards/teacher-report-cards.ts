import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { BehaviorSubject, catchError, combineLatest, map, of, shareReplay, startWith, switchMap } from 'rxjs';
import { TeacherGradesService, ClassGroupLite, ReportCardRow } from '../teacher/teacher-grades.service';

type Vm = {
  loading: boolean;
  error: string | null;
  classes: ClassGroupLite[];
  rows: ReportCardRow[];
};

@Component({
  selector: 'app-teacher-report-cards',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './teacher-report-cards.html',
})
export class TeacherReportCards {
  private api = inject(TeacherGradesService);
  private refresh$ = new BehaviorSubject<void>(undefined);

  selectedClassGroupId: number | null = null;
  termId : 1 | 2 | 3 = 1; // 1..3 (trim)

  private classes$ = this.refresh$.pipe(
    switchMap(() =>
      this.api.getMyClasses().pipe(
        map((classes) => ({ loading: false, classes, error: null as string | null })),
        startWith({ loading: true, classes: [] as ClassGroupLite[], error: null as string | null }),
        catchError((e) =>
          of({ loading: false, classes: [] as ClassGroupLite[], error: e?.error?.message || 'Erreur classes' })
        )
      )
    ),
    shareReplay(1)
  );

  private report$ = combineLatest([this.refresh$, this.classes$]).pipe(
    switchMap(([_, cs]) => {
      const classGroupId = this.selectedClassGroupId ?? cs.classes[0]?.id;
      if (this.selectedClassGroupId == null && classGroupId) this.selectedClassGroupId = classGroupId;

      if (!classGroupId) return of({ loading: false, rows: [] as ReportCardRow[], error: null as string | null });

      return this.api.getReportCards(classGroupId, this.termId).pipe(
        map((rows) => ({ loading: false, rows, error: null as string | null })),
        startWith({ loading: true, rows: [] as ReportCardRow[], error: null as string | null }),
        catchError((e) =>
          of({ loading: false, rows: [] as ReportCardRow[], error: e?.error?.message || 'Erreur bulletin' })
        )
      );
    }),
    shareReplay(1)
  );

  vm$ = combineLatest([this.classes$, this.report$]).pipe(
    map(([cs, rs]) => ({
      loading: cs.loading || rs.loading,
      error: cs.error || rs.error,
      classes: cs.classes,
      rows: rs.rows,
    }) satisfies Vm),
    shareReplay(1)
  );

  refresh() { this.refresh$.next(); }
  onFiltersChange() { this.refresh$.next(); }

  trackById = (_: number, x: { id: number }) => x.id;
  trackByStudentId = (_: number, x: ReportCardRow) => x.studentId;

  // helper affichage
  fmt(n: number | null) {
    return n == null ? '—' : n.toFixed(2);
  }
}

