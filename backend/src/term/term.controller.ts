import { Body, Controller, Get, Patch, Post, Query, Param, ParseIntPipe } from '@nestjs/common';
import { TermsService } from './term.service';

@Controller('terms')
export class TermsController {
  constructor(private readonly terms: TermsService) {}

  @Post()
  create(@Body() dto: any) {
    return this.terms.create(dto);
  }

  @Get()
  list(@Query('schoolYearId') schoolYearId?: string) {
    return this.terms.list(schoolYearId ? Number(schoolYearId) : undefined);
  }

  @Patch(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: any) {
    return this.terms.update(id, dto);
  }
}
