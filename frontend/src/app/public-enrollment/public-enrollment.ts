import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { catchError, EMPTY, finalize, of, switchMap } from 'rxjs';

import { EnrollmentService } from '../parent/enrollment.service';
import { CreatePublicEnrollmentDto } from '../parent/models';
import { AuthService } from '../auth/auth.service';

type Vm = {
  submitting: boolean;
  error: string | null;
  success: boolean;
};

type Option = { value: string; label: string };

type LevelKey = 'PRIMARY' | 'COLLEGE' | 'LYCEE';

@Component({
  selector: 'app-public-enrollment',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './public-enrollment.html',
  styleUrl: './public-enrollment.css',
})
export class PublicEnrollment {
  private enrollment = inject(EnrollmentService);
  private auth = inject(AuthService);
  private router = inject(Router);

  // VM
  vm: Vm = { submitting: false, error: null, success: false };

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

  form: CreatePublicEnrollmentDto = {
    parent: { fullName: '', email: '', phone: '', password: '' },
    children: [],
  };

  // ✅ nouveau modèle enfant côté front
  newChild = {
    firstName: '',
    lastName: '',
    birthDate: '',
    targetLevel: '' as '' | LevelKey,  // PRIMARY | COLLEGE | LYCEE
    targetCode: '',                   // CI | CP | ... | TERMINALE
    notes: '',
  };

  // quand le parent change de cycle => on recharge les classes
  onLevelChange() {
    const level = this.newChild.targetLevel;
    this.codes = level ? this.codesByLevel[level] ?? [] : [];
    this.newChild.targetCode = '';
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

    this.form.children.push({
      firstName,
      lastName,
      birthDate: this.newChild.birthDate || '',
      desiredLevel,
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

  removeChild(i: number) {
    this.form.children.splice(i, 1);
  }

  submit(): void {
    if (this.vm.submitting) return;
    this.vm.error = null;

    // normalize parent
    this.form.parent.fullName = (this.form.parent.fullName || '').trim();
    this.form.parent.email = (this.form.parent.email || '').trim().toLowerCase();
    this.form.parent.phone = (this.form.parent.phone || '').trim();
    this.form.parent.password = (this.form.parent.password || '').trim();

    // validations
    if (!this.form.parent.fullName) {
      this.vm.error = 'Veuillez renseigner le nom complet du parent.';
      return;
    }
    if (!this.form.parent.email) {
      this.vm.error = 'Veuillez renseigner un email.';
      return;
    }
    if (!this.form.parent.password || this.form.parent.password.length < 6) {
      this.vm.error = 'Le mot de passe doit contenir au moins 6 caractères.';
      return;
    }
    if (!this.form.children.length) {
      this.vm.error = 'Ajoutez au moins un enfant.';
      return;
    }

    this.vm.submitting = true;

    this.enrollment
      .createPublicEnrollment(this.form)
      .pipe(
        // auto-login après création
        switchMap(() =>
          this.auth.login(this.form.parent.email, this.form.parent.password).pipe(
            catchError(() => of(null))
          )
        ),
        finalize(() => (this.vm.submitting = false)),
        catchError((e) => {
          this.vm.error = e?.error?.message || 'Erreur lors de l’inscription.';
          return EMPTY;
        })
      )
      .subscribe((loginResult) => {
        // ✅ si login ok -> success
        if (loginResult) this.router.navigate(['/enrollment/success']);
        else this.router.navigate(['/auth/login']);
      });
  }

  // ✅ helper pour affichage lisible côté UI
  formatDesiredLevel(v: string): string {
    // v = "PRIMARY|CI"
    const [level, code] = (v || '').split('|');
    const levelLabel = this.levels.find(x => x.value === level)?.label ?? level ?? '—';

    const codeLabel =
      (level && (this.codesByLevel as any)[level]?.find((x: any) => x.value === code)?.label) ??
      code ??
      '—';

    return `${levelLabel} — ${codeLabel}`;
  }
}
