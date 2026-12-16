import { Module } from '@nestjs/common';
import { ListsModule } from '../lists/lists.module';
import { ItemsController } from './items.controller';
import { ItemsService } from './items.service';

@Module({
  imports: [ListsModule],
  controllers: [ItemsController],
  providers: [ItemsService],
})
export class ItemsModule {}
