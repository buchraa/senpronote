import { Body, Controller, Get, Param, ParseIntPipe, Post, Query, Req, UseGuards } from '@nestjs/common';
import { GradesService } from './grades.service';
import { UpsertGradesDto } from './dto/upsert-grades.dto';
import { JwtAuthGuard } from 'src/auth/jwt-auth.guard';
import { Role } from 'src/auth/role.enum';
import { Roles } from 'src/auth/roles.decorator';
import { RolesGuard } from 'src/auth/roles.guard';


@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.TEACHER)
@Controller()
export class GradesController {
    constructor(private readonly grades: GradesService) { }

    private getTeacherId(req: any): number | undefined {
        return req.user?.teacherId ?? undefined;
    }

    // ✅ endpoint UI demandé
    @Get('evaluations/:evaluationId/class/:classGroupId/students')
    async studentsWithGrades(
        @Param('evaluationId') evaluationId: string,
        @Param('classGroupId') classGroupId: string,
        @Req() req: any,
    ) {
        return this.grades.getStudentsWithGrades(
            Number(evaluationId),
            Number(classGroupId),
            this.getTeacherId(req),
        );
    }

    // ✅ bulk upsert notes
    @Post('evaluations/:evaluationId/grades')
    async upsert(
        @Param('evaluationId') evaluationId: string,
        @Body() dto: UpsertGradesDto,
        @Req() req: any,
    ) {
        return this.grades.upsertGrades(Number(evaluationId), dto, this.getTeacherId(req));
    }

    // ✅ bulletin MVP
    @Get('students/:studentId/report/:trimester')
    async report(
        @Param('studentId') studentId: string,
        @Param('trimester') trimester: string,
    ) {
        const t = Number(trimester) as 1 | 2 | 3;
        return this.grades.getStudentTrimesterReport(Number(studentId), t);
    }
    // ✅ Bulletin trimestriel simple (moyennes par matière + moyenne générale)
    // GET /grades/student/12/report?trimester=1
    @Get('student/:id/report')
    getStudentReport(
        @Param('id', ParseIntPipe) studentId: number,
        @Query('trimester') trimester: '1' | '2' | '3',
    ) {
        const t = Number(trimester) as 1 | 2 | 3;
        return this.grades.getStudentTrimesterReport(studentId, t);
    }
}
