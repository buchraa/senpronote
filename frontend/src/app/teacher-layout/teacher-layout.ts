import { Component, computed, inject, signal } from '@angular/core';
import { Teacher, TeacherService } from '../teacher/teacher.service';
import { toObservable } from '@angular/core/rxjs-interop';
import { switchMap, map, startWith, catchError, of } from 'rxjs';
import { CommonModule } from '@angular/common';
import { RouterLink, RouterModule, RouterOutlet } from '@angular/router';
import { AuthService } from '../auth/auth.service';
type Vm = {
  loading: boolean;
  error: string | null;
  teacher: Teacher | null;
};
type MenuItem = { label: string; to: any[]; roles?: string[] };

@Component({
  selector: 'app-teacher-layout',
  imports: [CommonModule, RouterLink, RouterOutlet],
  templateUrl: './teacher-layout.html',
  
})
export class TeacherLayout {
private svc = inject(TeacherService);
private auth = inject(AuthService);

    // trigger reload
  private reload = signal(0);
  private reload$ = toObservable(this.reload);
  
  // pour existing children: on modifie directement sur enrollment.children (binding)
  vm$ = this.reload$.pipe(
    switchMap(() =>
      this.svc.getMe().pipe(
        map((teacher) => ({ loading: false, error: null, teacher } as Vm)),
        startWith({ loading: true, error: null, teacher: null } as Vm),
        catchError((e) =>
          of({
            loading: false,
            error: e?.error?.message || 'Impossible de charger votre inscription.',
            teacher: null,
          } as Vm),
        ),
      ),
    ),
  );


  logout() {
    localStorage.removeItem('token');
    window.location.href = '/';
  }

  mobileOpen = signal(false);

  user = computed(() => this.auth.getCurrentUser()); // peut être null

  // menu staff + "admin pages" réutilisées
  menu: MenuItem[] = [
    { label: 'Accueil', to: ['/teacher/dashboard'] },
   { label: 'Reporting', to: ['/teacher/report-cards'] },
    //{ label: 'Utilisateurs', to: ['/teacher/users'] },
    { label: 'Classes', to: ['/teacher/evaluations'] },
  ];


  toggleMobile() {
    this.mobileOpen.set(!this.mobileOpen());
  }
}
