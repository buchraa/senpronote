// src/teachers/teacher-scope.controller.ts
import { Body, Controller, Get, Param, ParseIntPipe, Put, Query, Req, UseGuards } from '@nestjs/common';
import { TeachersService } from './teachers.service';
import { BulkSaveGradesDto } from './dto/teacher-grades.dto';
import { Roles } from 'src/auth/roles.decorator';
import { Role } from 'src/users/entities/user.entity';
import { JwtAuthGuard } from 'src/auth/jwt-auth.guard';
import { RolesGuard } from 'src/auth/roles.guard';
// import { AuthGuard } ... selon ton projet

@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.TEACHER)
@Controller('teacher-scope')
export class TeacherScopeController {
    constructor(private readonly teachers: TeachersService) { }

    @Get('me/classes')
    async myClasses(@Req() req: any) {
        const teacherId = req.user.teacherId; // adapte selon ton token
        console.log('test teacherId', req.user.teacherId);

        return this.teachers.getTeacherClasses(teacherId);
    }

    @Get('me/subjects')
    async mySubjects(@Req() req: any) {
        const teacherId = req.user.teacherId;
        console.log('test user', req.user);
        return this.teachers.getTeacherSubjects(teacherId);
    }

      @Get('me/classes-subjects')
  // @UseGuards(JwtAuthGuard)
  getMyClassesSubjects(@Req() req: any, @Query('schoolYearId') schoolYearId?: string) {
    return this.teachers.getMyClassesWithSubjects(req, schoolYearId ? Number(schoolYearId) : undefined);
  }

    // 1) Liste des évaluations (filtrées teacher)
    @Get('me/evaluations')
    listEvaluations(
        @Req() req: any,
        @Query('classGroupId', ParseIntPipe) classGroupId: number,
        @Query('subjectId', ParseIntPipe) subjectId: number,
        @Query('trimester', ParseIntPipe) trimester: number,
    ) {
        return this.teachers.listEvaluationsForMe(req, classGroupId, subjectId, trimester);
    }

    // 2) Elèves d’une classe + notes pour une évaluation
    @Get('evaluations/:evaluationId/grades')
    getEvaluationGrades(
        @Req() req: any,
        @Param('evaluationId', ParseIntPipe) evaluationId: number,
    ) {
        return this.teachers.getEvaluationGrades(req, evaluationId);
    }

    // 3) Sauvegarde bulk des notes
    @Put('evaluations/:evaluationId/grades/bulk')
    bulkSaveGrades(
        @Req() req: any,
        @Param('evaluationId', ParseIntPipe) evaluationId: number,
        @Body() dto: BulkSaveGradesDto,
    ) {
        return this.teachers.bulkSaveGrades(req, evaluationId, dto);
    }

    // 4) Bulletin MVP (moyennes par matière + moyenne générale)
    @Get('report-cards')
    getReportCards(
        @Req() req: any,
        @Query('classGroupId', ParseIntPipe) classGroupId: number,
        @Query('termId', ParseIntPipe) termId: '1' | '2' | '3', // si tu utilises trimester 1|2|3, remplace termId par trimester
    ) {
        const t = Number(termId) as 1 | 2 | 3;
        return this.teachers.getClassReportCards(req, classGroupId, t);
    }
}
