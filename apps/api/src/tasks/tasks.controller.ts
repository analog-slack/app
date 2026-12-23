import { AUTH_ACCESS_COOKIE } from '@app/shared';
import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Put,
  Query,
  UseGuards,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiCookieAuth,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiParam,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';

import { AuthErrorDto } from '../auth/auth.dto';
import { WorkspaceActor, WorkspaceSessionGuard } from '../workspaces/workspace-session.guard';
import {
  BoardTasksQueryDto,
  BoardDto,
  CreateTaskDto,
  CreateTaskTagDto,
  MoveTaskDto,
  TaskDto,
  TaskTagDto,
  TransferTaskDto,
  UpdateBoardColumnsDto,
  UpdateTaskDto,
} from './tasks.dto';
import { TasksService } from './tasks.service';

@ApiTags('tasks')
@ApiCookieAuth(AUTH_ACCESS_COOKIE)
@ApiUnauthorizedResponse({ type: AuthErrorDto })
@Controller('workspaces')
@UseGuards(WorkspaceSessionGuard)
@UsePipes(new ValidationPipe({ transform: true, whitelist: true }))
export class TasksController {
  constructor(private readonly tasks: TasksService) {}

  @Get(':workspaceId/projects/:projectId/board')
  @ApiParam({ name: 'workspaceId', schema: { type: 'string', format: 'uuid' } })
  @ApiParam({ name: 'projectId', schema: { type: 'string', format: 'uuid' } })
  @ApiOkResponse({ type: BoardDto })
  @ApiBadRequestResponse({ type: AuthErrorDto })
  @ApiNotFoundResponse({ type: AuthErrorDto })
  board(
    @Param('workspaceId', ParseUUIDPipe) workspaceId: string,
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @WorkspaceActor() actorId: string,
    @Query() query: BoardTasksQueryDto,
  ) {
    return this.tasks.getBoard(workspaceId, projectId, actorId, query);
  }

  @Get(':workspaceId/projects/:projectId/tags')
  @ApiParam({ name: 'workspaceId', schema: { type: 'string', format: 'uuid' } })
  @ApiParam({ name: 'projectId', schema: { type: 'string', format: 'uuid' } })
  @ApiOkResponse({ type: [TaskTagDto] })
  @ApiBadRequestResponse({ type: AuthErrorDto })
  @ApiNotFoundResponse({ type: AuthErrorDto })
  listTags(
    @Param('workspaceId', ParseUUIDPipe) workspaceId: string,
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @WorkspaceActor() actorId: string,
  ) {
    return this.tasks.listTags(workspaceId, projectId, actorId);
  }

  @Post(':workspaceId/projects/:projectId/tags')
  @ApiParam({ name: 'workspaceId', schema: { type: 'string', format: 'uuid' } })
  @ApiParam({ name: 'projectId', schema: { type: 'string', format: 'uuid' } })
  @ApiCreatedResponse({ type: TaskTagDto })
  @ApiBadRequestResponse({ type: AuthErrorDto })
  @ApiForbiddenResponse({ type: AuthErrorDto })
  @ApiNotFoundResponse({ type: AuthErrorDto })
  @ApiConflictResponse({ type: AuthErrorDto })
  createTag(
    @Param('workspaceId', ParseUUIDPipe) workspaceId: string,
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @WorkspaceActor() actorId: string,
    @Body() dto: CreateTaskTagDto,
  ) {
    return this.tasks.createTag(workspaceId, projectId, actorId, dto);
  }

  @Post(':workspaceId/projects/:projectId/tasks')
  @ApiParam({ name: 'workspaceId', schema: { type: 'string', format: 'uuid' } })
  @ApiParam({ name: 'projectId', schema: { type: 'string', format: 'uuid' } })
  @ApiCreatedResponse({ type: TaskDto })
  @ApiBadRequestResponse({ type: AuthErrorDto })
  @ApiForbiddenResponse({ type: AuthErrorDto })
  @ApiNotFoundResponse({ type: AuthErrorDto })
  @ApiConflictResponse({ type: AuthErrorDto })
  createTask(
    @Param('workspaceId', ParseUUIDPipe) workspaceId: string,
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @WorkspaceActor() actorId: string,
    @Body() dto: CreateTaskDto,
  ) {
    return this.tasks.createTask(workspaceId, projectId, actorId, dto);
  }

  @Patch(':workspaceId/projects/:projectId/tasks/:taskId')
  @ApiParam({ name: 'workspaceId', schema: { type: 'string', format: 'uuid' } })
  @ApiParam({ name: 'projectId', schema: { type: 'string', format: 'uuid' } })
  @ApiParam({ name: 'taskId', schema: { type: 'string', format: 'uuid' } })
  @ApiOkResponse({ type: TaskDto })
  @ApiBadRequestResponse({ type: AuthErrorDto })
  @ApiForbiddenResponse({ type: AuthErrorDto })
  @ApiNotFoundResponse({ type: AuthErrorDto })
  @ApiConflictResponse({ type: AuthErrorDto })
  updateTask(
    @Param('workspaceId', ParseUUIDPipe) workspaceId: string,
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Param('taskId', ParseUUIDPipe) taskId: string,
    @WorkspaceActor() actorId: string,
    @Body() dto: UpdateTaskDto,
  ) {
    return this.tasks.updateTask(workspaceId, projectId, taskId, actorId, dto);
  }

  @Post(':workspaceId/projects/:projectId/tasks/:taskId/move')
  @HttpCode(200)
  @ApiParam({ name: 'workspaceId', schema: { type: 'string', format: 'uuid' } })
  @ApiParam({ name: 'projectId', schema: { type: 'string', format: 'uuid' } })
  @ApiParam({ name: 'taskId', schema: { type: 'string', format: 'uuid' } })
  @ApiOkResponse({ type: TaskDto })
  @ApiBadRequestResponse({ type: AuthErrorDto })
  @ApiForbiddenResponse({ type: AuthErrorDto })
  @ApiNotFoundResponse({ type: AuthErrorDto })
  @ApiConflictResponse({ type: AuthErrorDto })
  moveTask(
    @Param('workspaceId', ParseUUIDPipe) workspaceId: string,
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Param('taskId', ParseUUIDPipe) taskId: string,
    @WorkspaceActor() actorId: string,
    @Body() dto: MoveTaskDto,
  ) {
    return this.tasks.moveTask(workspaceId, projectId, taskId, actorId, dto);
  }

  @Post(':workspaceId/projects/:projectId/tasks/:taskId/transfer')
  @HttpCode(200)
  @ApiParam({ name: 'workspaceId', schema: { type: 'string', format: 'uuid' } })
  @ApiParam({ name: 'projectId', schema: { type: 'string', format: 'uuid' } })
  @ApiParam({ name: 'taskId', schema: { type: 'string', format: 'uuid' } })
  @ApiOkResponse({ type: TaskDto })
  @ApiBadRequestResponse({ type: AuthErrorDto })
  @ApiForbiddenResponse({ type: AuthErrorDto })
  @ApiNotFoundResponse({ type: AuthErrorDto })
  @ApiConflictResponse({ type: AuthErrorDto })
  transferTask(
    @Param('workspaceId', ParseUUIDPipe) workspaceId: string,
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Param('taskId', ParseUUIDPipe) taskId: string,
    @WorkspaceActor() actorId: string,
    @Body() dto: TransferTaskDto,
  ) {
    return this.tasks.transferTask(workspaceId, projectId, taskId, actorId, dto);
  }

  @Put(':workspaceId/projects/:projectId/columns')
  @ApiParam({ name: 'workspaceId', schema: { type: 'string', format: 'uuid' } })
  @ApiParam({ name: 'projectId', schema: { type: 'string', format: 'uuid' } })
  @ApiOkResponse({ type: BoardDto })
  @ApiBadRequestResponse({ type: AuthErrorDto })
  @ApiForbiddenResponse({ type: AuthErrorDto })
  @ApiNotFoundResponse({ type: AuthErrorDto })
  @ApiConflictResponse({ type: AuthErrorDto })
  updateColumns(
    @Param('workspaceId', ParseUUIDPipe) workspaceId: string,
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @WorkspaceActor() actorId: string,
    @Body() dto: UpdateBoardColumnsDto,
  ) {
    return this.tasks.updateColumns(workspaceId, projectId, actorId, dto);
  }
}
