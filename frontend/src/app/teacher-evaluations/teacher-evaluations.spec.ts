import { ComponentFixture, TestBed } from '@angular/core/testing';

import { TeacherEvaluations } from './teacher-evaluations';

describe('TeacherEvaluations', () => {
  let component: TeacherEvaluations;
  let fixture: ComponentFixture<TeacherEvaluations>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TeacherEvaluations]
    })
    .compileComponents();

    fixture = TestBed.createComponent(TeacherEvaluations);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
