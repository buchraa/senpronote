// referential.controller.ts
import { Controller, Get, Query } from '@nestjs/common';
import { TargetLevel, TargetCode } from '../enrollment/entities/enrollment-child.entity';

@Controller('public/referential')
export class PublicReferentialController {
  @Get('class-levels')
  getLevels() {
    return [
      { value: TargetLevel.PRIMARY, label: 'Primaire' },
      { value: TargetLevel.COLLEGE, label: 'Collège' },
      { value: TargetLevel.LYCEE, label: 'Lycée' },
    ];
  }

  @Get('class-codes')
  getCodes(@Query('level') level: TargetLevel) {
    const map: Record<TargetLevel, TargetCode[]> = {
      [TargetLevel.PRIMARY]: [
        TargetCode.CI, TargetCode.CP, TargetCode.CE1, TargetCode.CE2, TargetCode.CM1, TargetCode.CM2,
      ],
      [TargetLevel.COLLEGE]: [
        TargetCode.SIXIEME, TargetCode.CINQUIEME, TargetCode.QUATRIEME, TargetCode.TROISIEME,
      ],
      [TargetLevel.LYCEE]: [
        TargetCode.SECONDE, TargetCode.PREMIERE, TargetCode.TERMINALE,
      ],
    };

    const list = map[level] ?? [];
    return list.map(v => ({ value: v, label: v }));
  }
}
