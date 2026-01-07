import { Component, inject } from '@angular/core';
import { Router, RouterModule } from '@angular/router';
import { BehaviorSubject, combineLatest, of } from 'rxjs';
import { catchError, filter, map, shareReplay, switchMap, tap } from 'rxjs/operators';
import { AuthService } from '../auth/auth.service'; // adapte le chemin
import { ClassGroupLite, SubjectLite, EvaluationLite, ClassWithSubjects } from '../teacher/models'; // adapte
import { TeacherGradesService } from '../teacher/teacher-grades.service';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

type Vm = {
  loading: boolean;
  error: string | null;
  classes: ClassGroupLite[];
  subjects: SubjectLite[];
  evaluations: EvaluationLite[];
};

@Component({
  selector: 'app-teacher-dashboard',
  imports: [CommonModule, RouterModule, FormsModule],

  templateUrl: './teacher-dasboard.html',
})
export class TeacherDashboard {
  private router = inject(Router);
  private auth = inject(AuthService);
  private api = inject(TeacherGradesService);

  // ---- UI selections
  selectedClassGroupId: number | null = null;
  selectedSubjectId: number | null = null;

  private selectedClassGroupId$ = new BehaviorSubject<number | null >(null); 
    private selectedSubjectId$ = new BehaviorSubject<number | null >(null); 


  // si tu veux filtrer / créer par trimestre (1..3)
  selectedTrimester: 1 | 2 | 3 = 1;

  // ouverture modale "créer évaluation"
  createEvalOpen = false;

  // données de la modale
  newEvalTitle = '';
  newEvalType: 'CONTROL' | 'EXAM' | 'HOMEWORK' = 'CONTROL';
  newEvalTrimester = 1;
  newEvalMaxScore: number = 20;
  newEvalDate = this.todayISO();

  // ---- refresh triggers
  private refresh$ = new BehaviorSubject<void>(undefined);

  // ---- (optionnel) schoolYearId (si tu as un endpoint active year côté front)
  // Mets-le à undefined si tu ne le gères pas encore.
  schoolYearId: number = 1;
  
  schoolYearId$ = this.api.getSchoolYears().pipe(
    map(y  =>  y?.id ?? null),
    filter((id) : id is number => id !== null),
     
    shareReplay(1)
  
  ); // {id,label,isActive}


 // classes+subjects
   private scope$ = this.schoolYearId$.pipe(
      switchMap((schoolYearId) => 
        this.api.getMyClassesWithSubjects(schoolYearId).pipe(
          map((rows: ClassWithSubjects[]) => ({ 
              classes: rows.map(r => r.classGroups),
    rows,
    error: null as string | null,
          
          })),
          catchError(e =>
            of({ 
classes: [],
      rows: [],
      error: e?.error?.message ?? 'Erreur chargement classes/matières',          
      })
          )
        )
      ),
      shareReplay(1)
    );
 


  // ---- load evaluations (selon classe + matière)
  private evaluations$ = combineLatest([
    this.scope$,
    this.refresh$,
  ]).pipe(
    switchMap(() => {
      if (!this.selectedClassGroupId || !this.selectedSubjectId) return of([]);
      return this.api
        .listEvaluations(this.selectedClassGroupId, this.selectedSubjectId, this.selectedTrimester)
        .pipe(catchError(() => of([])));
    }),
    shareReplay(1),
  );
  subjects$ = combineLatest([
  this.scope$,
  this.selectedClassGroupId$
]).pipe(
  map(([scope, classGroupId]) => {
    if (!classGroupId) return [];

    const row = scope.rows.find(
      r => r.classGroups.classGroupId === classGroupId
    );

    return row?.subjects ?? [];
  })
);


  // ---- VM pour template
  vm$ = combineLatest([this.scope$, this.evaluations$, this.subjects$]).pipe(
    map(([scope, evaluations, subjects]): Vm => ({
      loading: false,
      error: scope.error,
      classes: scope.classes,
      subjects: subjects,
      evaluations,
    })),
    // au tout début (avant 1er retour), tu peux afficher loading via le template
    shareReplay(1),
  );


  // si tu veux un vrai loading:
  // -> tu peux gérer avec un state séparé, mais je reste simple ici.

  // ---- events template
  onFiltersChange(id: number | null) {
    // quand on change classe/matière, on recharge la liste
    this.selectedClassGroupId$.next(id ?? null);
    this.selectedSubjectId$.next(null);
  }

    // ---- events template
  onSubjectChange(id: number | null) {
    // quand on change classe/matière, on recharge la liste
    this.selectedSubjectId$.next(id ?? null);
        this.refresh$.next();

  }

    onTrimestreChange(t: 1 | 2 | 3 ) {
      this.selectedTrimester = t;
    this.refresh$.next();
  }




  refresh() {
    this.refresh$.next();
  }

  // ---- FIX 1 : méthode appelée dans ton HTML
  openCreateEvaluation() {
    if (!this.selectedClassGroupId || !this.selectedSubjectId) return;
    this.createEvalOpen = true;
    this.newEvalTitle = '';
    this.newEvalType = 'CONTROL';
    this.newEvalMaxScore = 20;
    this.newEvalTrimester = 1;
    this.newEvalDate = this.todayISO();
  }

  closeCreateEvaluation() {
    this.createEvalOpen = false;
  }

  // ---- création évaluation
  createEvaluation() {
    if (!this.selectedClassGroupId || !this.selectedSubjectId) return;

    const dto = {
      classGroupId: this.selectedClassGroupId,
      subjectId: this.selectedSubjectId,
      schoolYearId: this.schoolYearId!, // si requis par backend
      title: this.newEvalTitle?.trim() || 'Évaluation',
      type: this.newEvalType,
      maxScore: Number(this.newEvalMaxScore ?? 20),
      trimester: this.selectedTrimester,
      date: this.newEvalDate, // si ton backend a un champ date (sinon retire)
    };

    // ⚠️ si schoolYearId est requis et pas défini => ça plantera côté back.
    // Donc soit tu le récupères avant, soit tu mets un activeYear dans le teacher layout.
    this.api.createEvaluation(dto).pipe(
      tap(() => {
        this.createEvalOpen = false;
        this.refresh$.next();
      }),
      catchError((e) => {
        alert(e?.error?.message ?? 'Erreur création évaluation');
        return of(null);
      }),
    ).subscribe();
  }

  // ---- FIX 2 : "Saisir notes" appelée dans ton HTML
  openGrades(evaluationId: number) {
    this.router.navigate(['/teacher/evaluations', evaluationId, 'grades']);
  }

  // utils
  private todayISO() {
    const d = new Date();
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  }


}
