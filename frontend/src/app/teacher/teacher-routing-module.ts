import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { AuthGuard } from '../auth/auth.guard';
import { RoleGuard } from '../auth/role.guard';
import { TeacherReportCards } from '../teacher-report-cards/teacher-report-cards';
import { TeacherEvaluationGrades } from '../teacher-evaluation-grades/teacher-evaluation-grades';
import { TeacherLayout } from '../teacher-layout/teacher-layout';
import { TeacherEvaluations } from '../teacher-evaluations/teacher-evaluations';

const routes: Routes = 
[
{
  path: '',
  component: TeacherLayout,
  canActivate: [AuthGuard, RoleGuard],
  data: { roles: ['TEACHER'] },
  children: [
    { path: 'dashboard', loadComponent: () => import('../teacher-dasboard/teacher-dasboard').then(m => m.TeacherDashboard) },
    { path: 'classes/:id', loadComponent: () => import('../teacher-class-details/teacher-class-details').then(m => m.TeacherClassDetails) },
    { path: 'evaluations/:id/grades', component: TeacherEvaluationGrades },
    { path: 'evaluations', component: TeacherEvaluations },    
    { path: 'report-cards', component: TeacherReportCards },
  ],
}
];

/**
 * 
 * const routes: Routes = [
   {
     path: '',
     component: ParentLayout,
     children: [
       { path: 'dashboard', component: ParentDashboard },
       { path: 'enrollment/wizard', component: ParentEnrollmentWizard },
       { path: 'enrollment/start', component: ParentEnrollment },
     ],
   }
 ];
 */

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class TeacherRoutingModule { }
