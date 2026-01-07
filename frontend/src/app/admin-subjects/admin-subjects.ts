import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { BehaviorSubject, catchError, finalize, map, of, shareReplay, switchMap } from 'rxjs';
import { SubjectDto } from '../admin/subject.models';
import { AdminService } from '../admin/admin.service';

type Vm = {
  loading: boolean;
  error: string | null;
  yearLabel: string;
  yearId: number;
  subjects: SubjectDto[];
};

@Component({
  selector: 'app-admin-subjects',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './admin-subjects.html',
})
export class AdminSubjects {
  private subjectsApi = inject(AdminService);

  private refresh$ = new BehaviorSubject<void>(undefined);

  // formulaire création
  createForm = { name: '', code: '', coefficient: 1 };

  // edition inline
  editingId: number | null = null;
  editForm = { name: '', code: '', coefficient: 1 };

  actionLoading = false;
  actionError: string | null = null;

  activeYear$ = this.subjectsApi.getSchoolYears().pipe(shareReplay(1));

  vm$ = this.refresh$.pipe(
    switchMap(() =>
      this.activeYear$.pipe(
        switchMap((year) =>
          this.subjectsApi.listSubject(year.id).pipe(
            map((subjects): Vm => ({
              loading: false,
              error: null,
              yearLabel: year.label,
              yearId: year.id,
              subjects,
            })),
            catchError((e) =>
              of({
                loading: false,
                error: e?.error?.message || 'Erreur chargement matières',
                yearLabel: year.label,
                yearId: year.id,
                subjects: [],
              } as Vm)
            )
          )
        ),
        // état loading (optionnel)
        // startWith({loading:true...}) si tu veux un skeleton
      )
    ),
    shareReplay(1)
  );

  refresh() {
    this.refresh$.next();
  }

  // ------- CREATE
  createSubject(yearId: number) {
    this.actionError = null;
    const name = (this.createForm.name || '').trim();
    const code = (this.createForm.code || '').trim();

    const coefficient = Number(this.createForm.coefficient ?? 1);

    if (!name) {
      this.actionError = 'Nom matière obligatoire.';
      return;
    }
    if (!Number.isFinite(coefficient) || coefficient <= 0) {
      this.actionError = 'Coefficient invalide (doit être > 0).';
      return;
    }

    this.actionLoading = true;
    this.subjectsApi
      .createSubject({ name, code, coefficient, schoolYearId: yearId })
      .pipe(finalize(() => (this.actionLoading = false)))
      .subscribe({
        next: () => {
          this.createForm = { name: '', code: '', coefficient: 1 };
          this.refresh();
        },
        error: (e) => (this.actionError = e?.error?.message || 'Erreur création matière'),
      });
  }

  // ------- EDIT
  startEdit(s: SubjectDto) {
    this.actionError = null;
    this.editingId = s.id;
    this.editForm = {
      name: s.name,
      code: s.code,
      coefficient: Number(s.coefficient ?? 1),
    };
  }

  cancelEdit() {
    this.editingId = null;
  }

  saveEdit(id: number) {
    this.actionError = null;
    const name = (this.editForm.name || '').trim();
    const code = (this.editForm.code || '').trim();

    const coefficient = Number(this.editForm.coefficient ?? 1);

    if (!name) {
      this.actionError = 'Nom matière obligatoire.';
      return;
    }
    if (!Number.isFinite(coefficient) || coefficient <= 0) {
      this.actionError = 'Coefficient invalide (doit être > 0).';
      return;
    }

    this.actionLoading = true;
    this.subjectsApi
      .updateSubject(id, { name, code, coefficient })
      .pipe(finalize(() => (this.actionLoading = false)))
      .subscribe({
        next: () => {
          this.editingId = null;
          this.refresh();
        },
        error: (e) => (this.actionError = e?.error?.message || 'Erreur mise à jour matière'),
      });
  }

  // ------- DELETE
  removeSubject(id: number) {
    this.actionError = null;
    const ok = confirm('Supprimer cette matière ?');
    if (!ok) return;

    this.actionLoading = true;
    this.subjectsApi
      .remove(id)
      .pipe(finalize(() => (this.actionLoading = false)))
      .subscribe({
        next: () => this.refresh(),
        error: (e) => (this.actionError = e?.error?.message || 'Erreur suppression matière'),
      });
  }
}
