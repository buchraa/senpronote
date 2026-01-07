import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Patch,
  Delete,
  ParseIntPipe,
  UseGuards,
  Req,
  Query,
  ForbiddenException,
} from '@nestjs/common';
import { TeachersService } from './teachers.service';
import { CreateTeacherDto } from './dto/create-teacher.dto';
import { UpdateTeacherDto } from './dto/update-teacher.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { Role } from '../auth/role.enum';

import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { AssignSubjectsToTeacherDto } from './dto/assign-subjects-to-teacher.dto';
import { RemoveAssignmentDto } from './dto/remove-assignment.dto';
import { SchoolYearService } from 'src/schoolYear/schoolYear.service';

@ApiTags('Teachers - Gestion des professeurs')
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('teachers')
export class TeachersController {
  constructor(private readonly teachersService: TeachersService,
            private readonly schoolService: SchoolYearService
    
  ) { }

  @Get('dashboard')
  @Roles(Role.ADMIN, Role.BENEVOL, Role.TEACHER)
  getMyTeacher(@Req() req) {
    return this.teachersService.getMyTeacherDashboard(req.user.teacherId);
  }

  @Get('me')
  getMe(@Req() req) {
    const teacherId = req.user.teacherId;
    if (!teacherId) {
      console.log('Teacher ID not found in request:', req.user);
      throw new ForbiddenException('Utilisateur non rattaché à un prof');
    }
    return this.teachersService.findOne(teacherId);
  }
      @Get('school-year/active')
    getActive() {
        return this.schoolService.getActiveYear();
    }

    @Get('school-year')
    findAllSchoolYears() {
        return this.schoolService.findAll();
    }

  // ADMIN & BENEVOL peuvent gérer les profs
  @Post()
  @Roles(Role.ADMIN, Role.BENEVOL)
  create(@Body() dto: CreateTeacherDto) {
    return this.teachersService.create(dto);
  }

  @Get('list-teachers')
  @Roles(Role.ADMIN, Role.BENEVOL)
  findAll() {
    return this.teachersService.findAll();
  }

  // POST /admin/class-groups/:id/subjects/assign
  @Post(':id/subjects/assign')
  assignSubjects(
    @Param('id', ParseIntPipe) classGroupId: number,
    @Body() dto: AssignSubjectsToTeacherDto,
  ) {
    console.log('schoolYearId: ', dto.schoolYearId);
    return this.teachersService.assignSubjectsToTeacherInClass(classGroupId, dto);
  }

  // DELETE /admin/class-groups/:id/subjects/assign
  @Delete(':id/subjects/assign')
  removeAssignment(
    @Param('id', ParseIntPipe) classGroupId: number,
    @Body() dto: RemoveAssignmentDto,
  ) {

    return this.teachersService.removeAssignmentForClass(classGroupId, dto);
  }

  // GET /admin/class-groups/:id/subjects/assignments?schoolYearId=1
  @Get(':id/subjects/assignments')
  listAssignments(
    @Param('id', ParseIntPipe) classGroupId: number,
    @Query('schoolYearId') schoolYearId?: string,
  ) {
    return this.teachersService.listAssignmentsForClass(classGroupId, schoolYearId ? Number(schoolYearId) : undefined);
  }

  @Get('classes/:classId')
  @Roles(Role.ADMIN, Role.BENEVOL, Role.TEACHER)
  getMyClass(@Req() req, @Param('classId') classId: string) {
    return this.teachersService.getMyClassDetail(req.user.teacherId, +classId);
  }

  @Get(':id')
  @Roles(Role.ADMIN, Role.BENEVOL, Role.TEACHER)
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.teachersService.findOne(id);
  }

  @Patch(':id')
  @Roles(Role.ADMIN, Role.BENEVOL)
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateTeacherDto,
  ) {
    return this.teachersService.update(id, dto);
  }

  @Delete(':id')
  @Roles(Role.ADMIN)
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.teachersService.remove(id);
  }
}
