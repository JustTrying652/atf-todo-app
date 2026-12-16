import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import type { User } from '../db/schema';
import { CreateListDto, UpdateListDto } from './dto/list.dto';
import { ListsService } from './lists.service';

@ApiTags('Lists')
@ApiBearerAuth()
@Controller('lists')
export class ListsController {
  constructor(private listsService: ListsService) {}

  @Get()
  @ApiOperation({ summary: "The user's lists, with open and total counts" })
  findAll(@CurrentUser() user: User) {
    return this.listsService.findAllForUser(user.id);
  }

  @Post()
  @ApiOperation({ summary: 'Create a list' })
  create(@CurrentUser() user: User, @Body() dto: CreateListDto) {
    return this.listsService.create(user.id, dto.name);
  }

  @Get(':id')
  @ApiOperation({ summary: 'A list with its items' })
  findOne(
    @CurrentUser() user: User,
    @Param('id', new ParseUUIDPipe()) id: string,
  ) {
    return this.listsService.findOne(id, user.id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Rename a list' })
  rename(
    @CurrentUser() user: User,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateListDto,
  ) {
    return this.listsService.rename(id, user.id, dto.name);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a list and all its items' })
  remove(
    @CurrentUser() user: User,
    @Param('id', new ParseUUIDPipe()) id: string,
  ) {
    return this.listsService.delete(id, user.id);
  }
}
