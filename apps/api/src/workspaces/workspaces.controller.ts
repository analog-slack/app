import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  UseGuards,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { AUTH_ACCESS_COOKIE } from '@app/shared';
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiCookieAuth,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiParam,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';

import { AuthErrorDto } from '../auth/auth.dto';
import { WorkspaceActor, WorkspaceSessionGuard } from './workspace-session.guard';
import {
  CreateWorkspaceDto,
  CreateWorkspaceProjectDto,
  TransferWorkspaceOwnershipDto,
  UpdateWorkspaceMemberRoleDto,
  WorkspaceDto,
  WorkspaceMemberDto,
  WorkspaceProjectDto,
  WorkspaceSummaryDto,
} from './workspaces.dto';
import { WorkspacesService } from './workspaces.service';

@ApiTags('workspaces')
@ApiCookieAuth(AUTH_ACCESS_COOKIE)
@ApiUnauthorizedResponse({ type: AuthErrorDto })
@Controller('workspaces')
@UseGuards(WorkspaceSessionGuard)
@UsePipes(new ValidationPipe({ transform: true, whitelist: true }))
export class WorkspacesController {
  constructor(private readonly workspaces: WorkspacesService) {}

  @Post()
  @ApiCreatedResponse({ type: WorkspaceDto })
  @ApiBadRequestResponse({ type: AuthErrorDto })
  @ApiForbiddenResponse({ type: AuthErrorDto })
  @ApiConflictResponse({ type: AuthErrorDto })
  create(@WorkspaceActor() actorId: string, @Body() dto: CreateWorkspaceDto) {
    return this.workspaces.create(actorId, dto);
  }

  @Get()
  @ApiOkResponse({ type: [WorkspaceSummaryDto] })
  list(@WorkspaceActor() actorId: string) {
    return this.workspaces.list(actorId);
  }

  @Get(':workspaceId')
  @ApiParam({ name: 'workspaceId', schema: { type: 'string', format: 'uuid' } })
  @ApiOkResponse({ type: WorkspaceSummaryDto })
  @ApiBadRequestResponse({ type: AuthErrorDto })
  @ApiNotFoundResponse({ type: AuthErrorDto })
  get(@Param('workspaceId', ParseUUIDPipe) workspaceId: string, @WorkspaceActor() actorId: string) {
    return this.workspaces.get(workspaceId, actorId);
  }

  @Patch(':workspaceId')
  @ApiParam({ name: 'workspaceId', schema: { type: 'string', format: 'uuid' } })
  @ApiOkResponse({ type: WorkspaceDto })
  @ApiBadRequestResponse({ type: AuthErrorDto })
  @ApiForbiddenResponse({ type: AuthErrorDto })
  @ApiNotFoundResponse({ type: AuthErrorDto })
  @ApiConflictResponse({ type: AuthErrorDto })
  update(
    @Param('workspaceId', ParseUUIDPipe) workspaceId: string,
    @WorkspaceActor() actorId: string,
    @Body() dto: CreateWorkspaceDto,
  ) {
    return this.workspaces.update(workspaceId, actorId, dto);
  }

  @Delete(':workspaceId')
  @HttpCode(204)
  @ApiParam({ name: 'workspaceId', schema: { type: 'string', format: 'uuid' } })
  @ApiNoContentResponse()
  @ApiBadRequestResponse({ type: AuthErrorDto })
  @ApiForbiddenResponse({ type: AuthErrorDto })
  @ApiNotFoundResponse({ type: AuthErrorDto })
  @ApiConflictResponse({ type: AuthErrorDto })
  remove(
    @Param('workspaceId', ParseUUIDPipe) workspaceId: string,
    @WorkspaceActor() actorId: string,
  ) {
    return this.workspaces.remove(workspaceId, actorId);
  }

  @Get(':workspaceId/projects')
  @ApiParam({ name: 'workspaceId', schema: { type: 'string', format: 'uuid' } })
  @ApiOkResponse({ type: [WorkspaceProjectDto] })
  @ApiBadRequestResponse({ type: AuthErrorDto })
  @ApiNotFoundResponse({ type: AuthErrorDto })
  listProjects(
    @Param('workspaceId', ParseUUIDPipe) workspaceId: string,
    @WorkspaceActor() actorId: string,
  ) {
    return this.workspaces.listProjects(workspaceId, actorId);
  }

  @Post(':workspaceId/projects')
  @ApiParam({ name: 'workspaceId', schema: { type: 'string', format: 'uuid' } })
  @ApiCreatedResponse({ type: WorkspaceProjectDto })
  @ApiBadRequestResponse({ type: AuthErrorDto })
  @ApiForbiddenResponse({ type: AuthErrorDto })
  @ApiNotFoundResponse({ type: AuthErrorDto })
  createProject(
    @Param('workspaceId', ParseUUIDPipe) workspaceId: string,
    @WorkspaceActor() actorId: string,
    @Body() dto: CreateWorkspaceProjectDto,
  ) {
    return this.workspaces.createProject(workspaceId, actorId, dto);
  }

  @Delete(':workspaceId/projects/:projectId')
  @HttpCode(204)
  @ApiParam({ name: 'workspaceId', schema: { type: 'string', format: 'uuid' } })
  @ApiParam({ name: 'projectId', schema: { type: 'string', format: 'uuid' } })
  @ApiNoContentResponse()
  @ApiBadRequestResponse({ type: AuthErrorDto })
  @ApiForbiddenResponse({ type: AuthErrorDto })
  @ApiNotFoundResponse({ type: AuthErrorDto })
  @ApiConflictResponse({ type: AuthErrorDto })
  removeProject(
    @Param('workspaceId', ParseUUIDPipe) workspaceId: string,
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @WorkspaceActor() actorId: string,
  ) {
    return this.workspaces.removeProject(workspaceId, actorId, projectId);
  }

  @Get(':workspaceId/members')
  @ApiParam({ name: 'workspaceId', schema: { type: 'string', format: 'uuid' } })
  @ApiOkResponse({ type: [WorkspaceMemberDto] })
  @ApiBadRequestResponse({ type: AuthErrorDto })
  @ApiNotFoundResponse({ type: AuthErrorDto })
  listMembers(
    @Param('workspaceId', ParseUUIDPipe) workspaceId: string,
    @WorkspaceActor() actorId: string,
  ) {
    return this.workspaces.listMembers(workspaceId, actorId);
  }

  @Patch(':workspaceId/members/:userId')
  @ApiParam({ name: 'workspaceId', schema: { type: 'string', format: 'uuid' } })
  @ApiParam({ name: 'userId', schema: { type: 'string', format: 'uuid' } })
  @ApiOkResponse({ type: WorkspaceMemberDto })
  @ApiBadRequestResponse({ type: AuthErrorDto })
  @ApiNotFoundResponse({ type: AuthErrorDto })
  @ApiForbiddenResponse({ type: AuthErrorDto })
  @ApiConflictResponse({ type: AuthErrorDto })
  updateMemberRole(
    @Param('workspaceId', ParseUUIDPipe) workspaceId: string,
    @Param('userId', ParseUUIDPipe) userId: string,
    @WorkspaceActor() actorId: string,
    @Body() dto: UpdateWorkspaceMemberRoleDto,
  ) {
    return this.workspaces.updateMemberRole(workspaceId, actorId, userId, dto.role);
  }

  @Delete(':workspaceId/members/:userId')
  @HttpCode(204)
  @ApiParam({ name: 'workspaceId', schema: { type: 'string', format: 'uuid' } })
  @ApiParam({ name: 'userId', schema: { type: 'string', format: 'uuid' } })
  @ApiNoContentResponse()
  @ApiBadRequestResponse({ type: AuthErrorDto })
  @ApiNotFoundResponse({ type: AuthErrorDto })
  @ApiForbiddenResponse({ type: AuthErrorDto })
  @ApiConflictResponse({ type: AuthErrorDto })
  removeMember(
    @Param('workspaceId', ParseUUIDPipe) workspaceId: string,
    @Param('userId', ParseUUIDPipe) userId: string,
    @WorkspaceActor() actorId: string,
  ) {
    return this.workspaces.removeMember(workspaceId, actorId, userId);
  }

  @Post(':workspaceId/ownership/transfer')
  @HttpCode(200)
  @ApiParam({ name: 'workspaceId', schema: { type: 'string', format: 'uuid' } })
  @ApiOkResponse({ type: WorkspaceDto })
  @ApiBadRequestResponse({ type: AuthErrorDto })
  @ApiNotFoundResponse({ type: AuthErrorDto })
  @ApiForbiddenResponse({ type: AuthErrorDto })
  @ApiConflictResponse({ type: AuthErrorDto })
  transferOwnership(
    @Param('workspaceId', ParseUUIDPipe) workspaceId: string,
    @WorkspaceActor() actorId: string,
    @Body() dto: TransferWorkspaceOwnershipDto,
  ) {
    return this.workspaces.transferOwnership(workspaceId, actorId, dto.userId);
  }
}
