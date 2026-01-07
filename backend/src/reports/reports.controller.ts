// src/reports/reports.controller.ts
import { Controller, Get, Param, Query } from '@nestjs/common';
import { ReportsService } from './reports.service';

@Controller('reports')
export class ReportsController {
  constructor(private readonly service: ReportsService) {}

  // /reports/trimester/123?schoolYearId=1&trimester=1
  @Get('trimester/:studentId')
  getTrimester(
    @Param('studentId') studentId: string,
    @Query('schoolYearId') schoolYearId: string,
    @Query('trimester') trimester: string,
  ) {
    return this.service.getTrimesterReport(Number(studentId), Number(schoolYearId), Number(trimester));
  }
}
