import { Body, Controller, Get, Param, Post, Req, UseGuards } from '@nestjs/common';
import { EvaluationsService } from './evaluations.service';
import { CreateEvaluationDto } from './dto/create-evaluation.dto';
import { JwtAuthGuard } from 'src/auth/jwt-auth.guard';
import { RolesGuard } from 'src/auth/roles.guard';


@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('evaluations')
export class EvaluationsController {
  constructor(private readonly evaluations: EvaluationsService) {}

  private getTeacherId(req: any): number | undefined {
    // ✅ adapte à ton payload JWT
    // ex: return req.user?.teacherId;
    console.log('req user.teacherId', req.user.teacherId);
    return req.user?.teacherId ?? undefined;
  }

  @Post()
  async create(@Body() dto: CreateEvaluationDto, @Req() req: any) {
    return this.evaluations.create(dto, this.getTeacherId(req));
  }

  @Get('class/:classGroupId')
  async listByClass(@Param('classGroupId') classGroupId: string, @Req() req: any) {
    return this.evaluations.listByClass(Number(classGroupId), this.getTeacherId(req));
  }

  @Get(':id')
  async getOne(@Param('id') id: string) {
    return this.evaluations.getOne(Number(id));
  }
}
