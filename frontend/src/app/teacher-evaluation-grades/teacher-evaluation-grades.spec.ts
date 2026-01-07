import { ComponentFixture, TestBed } from '@angular/core/testing';

import { TeacherEvaluationGrades } from './teacher-evaluation-grades';

describe('TeacherEvaluationGrades', () => {
  let component: TeacherEvaluationGrades;
  let fixture: ComponentFixture<TeacherEvaluationGrades>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TeacherEvaluationGrades]
    })
    .compileComponents();

    fixture = TestBed.createComponent(TeacherEvaluationGrades);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
