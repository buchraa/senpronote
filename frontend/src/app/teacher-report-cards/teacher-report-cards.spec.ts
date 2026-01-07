import { ComponentFixture, TestBed } from '@angular/core/testing';

import { TeacherReportCards } from './teacher-report-cards';

describe('TeacherReportCards', () => {
  let component: TeacherReportCards;
  let fixture: ComponentFixture<TeacherReportCards>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TeacherReportCards]
    })
    .compileComponents();

    fixture = TestBed.createComponent(TeacherReportCards);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
