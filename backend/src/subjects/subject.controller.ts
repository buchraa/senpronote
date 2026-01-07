import { Body, Controller, Get, Patch, Post, Query, Param, ParseIntPipe, Delete } from '@nestjs/common';
import { SubjectsService } from './subjects.service';

@Controller('subjects')
export class SubjectsController {
  constructor(private readonly subjects: SubjectsService) {}

  @Post()
  create(@Body() dto: any) {
    return this.subjects.create(dto);
  }

  @Get()
  list(@Query('schoolYearId') schoolYearId?: string) {
    console.log('schoolYearId', schoolYearId )
    return this.subjects.list(schoolYearId ? Number(schoolYearId) : undefined);
  }

  @Patch(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: any) {
    return this.subjects.update(id, dto);
  }

    @Delete(':id')
    remove(@Param('id', ParseIntPipe) id: number) {
      return this.subjects.remove(id);
    }
}
