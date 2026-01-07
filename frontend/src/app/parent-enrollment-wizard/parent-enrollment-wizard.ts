import { CommonModule } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { catchError, map, of, startWith, switchMap } from 'rxjs';
import { EnrollmentService, ParentEnrollmentItem, UpdateEnrollmentDto } from '../parent/enrollment.service';
import { toObservable } from '@angular/core/rxjs-interop';

type Vm = {
  loading: boolean;
  error: string | null;
  enrollment: ParentEnrollmentItem | null;
};

type Option = { value: string; label: string };

type LevelKey = 'PRIMARY' | 'COLLEGE' | 'LYCEE';


@Component({
  standalone: true,
  selector: 'app-parent-enrollment-wizard',
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './parent-enrollment-wizard.html',
})
export class ParentEnrollmentWizard {
  private svc = inject(EnrollmentService);
  private router = inject(Router);
  vm: Vm = { loading: false, error: null, enrollment: null };

    // ✅ Cycles France
  levels: Option[] = [
    { value: 'PRIMARY', label: 'Primaire' },
    { value: 'COLLEGE', label: 'Collège' },
    { value: 'LYCEE', label: 'Lycée' },
  ];

  private codesByLevel: Record<LevelKey, Option[]> = {
    PRIMARY: [
      { value: 'CI', label: 'CI' },
      { value: 'CP', label: 'CP' },
      { value: 'CE1', label: 'CE1' },
      { value: 'CE2', label: 'CE2' },
      { value: 'CM1', label: 'CM1' },
      { value: 'CM2', label: 'CM2' },
    ],
    COLLEGE: [
      { value: 'SIXIEME', label: '6e' },
      { value: 'CINQUIEME', label: '5e' },
      { value: 'QUATRIEME', label: '4e' },
      { value: 'TROISIEME', label: '3e' },
    ],
    LYCEE: [
      { value: 'SECONDE', label: '2nde' },
      { value: 'PREMIERE', label: '1ère' },
      { value: 'TERMINALE', label: 'Terminale' },
    ],
  };

  // options affichées pour “classe”
  codes: Option[] = [];

  // trigger reload
  private reload = signal(0);
  private reload$ = toObservable(this.reload);


  saving = signal(false);
  saveError = signal<string | null>(null);

  // state local pour les "newChildren" du wizard
  newChildren = signal<Array<{ firstName: string; lastName: string; birthDate?: string; desiredLevel?: string; notes?: string }>>([]);

  newChild = {
    firstName: '',
    lastName: '',
    birthDate: '',
    targetLevel: '' as '' | LevelKey,  // PRIMARY | COLLEGE | LYCEE
    targetCode: '',                   // CI | CP | ... | TERMINALE
    notes: '',
  };
  // pour existing children: on modifie directement sur enrollment.children (binding)
  vm$ = this.reload$.pipe(
    switchMap(() =>
      this.svc.getCurrent().pipe(
        map((enrollment) => ({ loading: false, error: null, enrollment } as Vm)),
        startWith({ loading: true, error: null, enrollment: null } as Vm),
        catchError((e) =>
          of({
            loading: false,
            error: e?.error?.message || 'Impossible de charger votre inscription.',
            enrollment: null,
          } as Vm),
        ),
      ),
    ),
  );

  // helpers template
  hasEnrollment = (vm: Vm) => !!vm.enrollment;

    // quand le parent change de cycle => on recharge les classes
  onLevelChange() {
    const level = this.newChild.targetLevel;
    this.codes = level ? this.codesByLevel[level] ?? [] : [];
    this.newChild.targetCode = '';
  }

  addNewChild() {
    this.newChildren.update((arr) => [...arr, { firstName: '', lastName: '', desiredLevel: '' }]);
  }

    addChild() {
    this.vm.error = null;

    const firstName = (this.newChild.firstName || '').trim();
    const lastName = (this.newChild.lastName || '').trim();

    if (!firstName || !lastName) {
      this.vm.error = "Prénom et nom de l'enfant sont obligatoires.";
      return;
    }

    if (!this.newChild.targetLevel) {
      this.vm.error = 'Veuillez choisir un cycle (primaire/collège/lycée).';
      return;
    }

    if (!this.newChild.targetCode) {
      this.vm.error = 'Veuillez choisir une classe (CI/CP/.../Terminale).';
      return;
    }

    // ✅ compat : on met “PRIMARY|CI” dans desiredLevel (sans casser le backend)
    const desiredLevel = `${this.newChild.targetLevel}|${this.newChild.targetCode}`;

    this.newChildren.update({
      firstName,
      lastName,
      birthDate: this.newChild.birthDate || '',
      desiredLevel: desiredLevel,
      notes: (this.newChild.notes || '').trim(),
    } as any);

    // reset
    this.newChild = {
      firstName: '',
      lastName: '',
      birthDate: '',
      targetLevel: '',
      targetCode: '',
      notes: '',
    };
    this.codes = [];
  }

  removeNewChild(idx: number) {
    this.newChildren.update((arr) => arr.filter((_, i) => i !== idx));
  }

  refresh() {
    // technique simple: recharger en naviguant vers la même route
    // ou faire un "reload signal" si tu as un vrai subject
    this.router.navigateByUrl('/parent/enrollment/start').then(() => {
      this.router.navigateByUrl('/parent/enrollment/wizard');
    });
  }

  saveDraft(enrollment: ParentEnrollmentItem) {
    this.saveError.set(null);
    this.saving.set(true);

        const desiredLevel = `${this.newChild.targetLevel}|${this.newChild.targetCode}`;


    const payload: UpdateEnrollmentDto = {
      existingChildren: (enrollment.children || []).map((c) => ({
        enrollmentChildId: c.id,
        desiredLevel: c.desiredLevel ?? null,
        notes: c.notes ?? null,
      })),
      newChildren: this.newChildren().map((c) => ({
        firstName: c.firstName,
        lastName: c.lastName,
        birthDate: c.birthDate ?? null,
        desiredLevel: desiredLevel ?? null,
        notes: c.notes ?? null,
      })),
      submit: false,
    };
console.log(payload);

  this.svc.updateCurrent(payload).subscribe({
      next: () => {
        this.saving.set(false);
        // après save, on vide les newChildren car elles sont persistées côté back
        this.newChildren.set([]);
        // on recharge l’écran
        this.refresh();
      },
      error: (e) => {
        this.saving.set(false);
        this.saveError.set(e?.error?.message || 'Erreur lors de la sauvegarde.');
      },
    });
  }

  submit(enrollment: ParentEnrollmentItem) {
    this.saveError.set(null);
    this.saving.set(true);
        const desiredLevel = `${this.newChild.targetLevel}|${this.newChild.targetCode}`;

    // submit = PATCH current { submit:true } (ton back le gère déjà)
    const payload: UpdateEnrollmentDto = {
      existingChildren: (enrollment.children || []).map((c) => ({
        enrollmentChildId: c.id,
        desiredLevel: c.desiredLevel ?? null,
        notes: c.notes ?? null,
      })),
      newChildren: this.newChildren().map((c) => ({
        firstName: c.firstName,
        lastName: c.lastName,
        birthDate: c.birthDate ?? null,
        desiredLevel: desiredLevel ?? null,
        notes: c.notes ?? null,
      })),
      submit: true,
    };
console.log(payload);
   this.svc.submitCurrent(payload).subscribe({
      next: () => {
        this.saving.set(false);
        this.router.navigate(['/enrollment/success']);
      },
      error: (e) => {
        this.saving.set(false);
        this.saveError.set(e?.error?.message || 'Erreur lors de la soumission.');
      },
    });
  }
  back() {
    this.router.navigateByUrl('/parent/dashboard');
  }
  
}
