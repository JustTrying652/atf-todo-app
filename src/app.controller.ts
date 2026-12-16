import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { sql } from 'drizzle-orm';
import { Public } from './common/decorators/public.decorator';
import { db } from './db';

@ApiTags('Health')
@Controller()
export class AppController {
  @Public()
  @Get('health')
  @ApiOperation({ summary: 'Health check for the hosting platform' })
  async health() {
    await db.execute(sql`select 1`);
    return { status: 'ok' };
  }
}
