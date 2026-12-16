import {
  Body,
  Controller,
  Delete,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import type { User } from '../db/schema';
import { CreateItemDto, UpdateItemDto } from './dto/item.dto';
import { ItemsService } from './items.service';

@ApiTags('Items')
@ApiBearerAuth()
@Controller()
export class ItemsController {
  constructor(private itemsService: ItemsService) {}

  @Post('lists/:listId/items')
  @ApiOperation({ summary: 'Add an item to a list' })
  create(
    @CurrentUser() user: User,
    @Param('listId', new ParseUUIDPipe()) listId: string,
    @Body() dto: CreateItemDto,
  ) {
    return this.itemsService.create(listId, user.id, dto);
  }

  @Patch('items/:id')
  @ApiOperation({ summary: 'Edit an item’s text and/or mark it done/not done' })
  update(
    @CurrentUser() user: User,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateItemDto,
  ) {
    return this.itemsService.update(id, user.id, dto);
  }

  @Delete('items/:id')
  @ApiOperation({ summary: 'Delete an item' })
  remove(
    @CurrentUser() user: User,
    @Param('id', new ParseUUIDPipe()) id: string,
  ) {
    return this.itemsService.delete(id, user.id);
  }
}
