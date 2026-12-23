import { AUTH_ACCESS_COOKIE } from '@app/shared';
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
import { WorkspaceProjectDto } from '../workspaces/workspaces.dto';
import { WorkspaceActor, WorkspaceSessionGuard } from '../workspaces/workspace-session.guard';
import {
  AddProjectMemberDto,
  OwnedProjectDto,
  ProjectMemberDto,
  TransferProjectOwnershipDto,
  UpdateProjectMemberRoleDto,
  UpdateWorkspaceProjectDto,
} from './projects.dto';
import { ProjectsService } from './projects.service';

const workspaceIdParam = {
  name: 'workspaceId',
  schema: { type: 'string', format: 'uuid' },
} as const;
const projectIdParam = { name: 'projectId', schema: { type: 'string', format: 'uuid' } } as const;
const userIdParam = { name: 'userId', schema: { type: 'string', format: 'uuid' } } as const;

@ApiTags('projects')
@ApiCookieAuth(AUTH_ACCESS_COOKIE)
@ApiUnauthorizedResponse({ type: AuthErrorDto })
@Controller('workspaces/:workspaceId/projects')
@UseGuards(WorkspaceSessionGuard)
@UsePipes(new ValidationPipe({ transform: true, whitelist: true }))
export class ProjectsController {
  constructor(private readonly projects: ProjectsService) {}

  @Get(':projectId')
  @ApiParam(workspaceIdParam)
  @ApiParam(projectIdParam)
  @ApiOkResponse({ type: WorkspaceProjectDto })
  @ApiNotFoundResponse({ type: AuthErrorDto })
  getProject(
    @Param('workspaceId', ParseUUIDPipe) workspaceId: string,
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @WorkspaceActor() actorId: string,
  ) {
    return this.projects.getProject(workspaceId, projectId, actorId);
  }

  @Patch(':projectId')
  @ApiParam(workspaceIdParam)
  @ApiParam(projectIdParam)
  @ApiOkResponse({ type: WorkspaceProjectDto })
  @ApiBadRequestResponse({ type: AuthErrorDto })
  @ApiForbiddenResponse({ type: AuthErrorDto })
  @ApiNotFoundResponse({ type: AuthErrorDto })
  @ApiConflictResponse({ type: AuthErrorDto })
  updateProject(
    @Param('workspaceId', ParseUUIDPipe) workspaceId: string,
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @WorkspaceActor() actorId: string,
    @Body() dto: UpdateWorkspaceProjectDto,
  ) {
    return this.projects.updateProject(workspaceId, projectId, actorId, dto);
  }

  @Delete(':projectId')
  @HttpCode(204)
  @ApiParam(workspaceIdParam)
  @ApiParam(projectIdParam)
  @ApiNoContentResponse()
  @ApiForbiddenResponse({ type: AuthErrorDto })
  @ApiNotFoundResponse({ type: AuthErrorDto })
  @ApiConflictResponse({ type: AuthErrorDto })
  deleteProject(
    @Param('workspaceId', ParseUUIDPipe) workspaceId: string,
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @WorkspaceActor() actorId: string,
  ) {
    return this.projects.deleteProject(workspaceId, projectId, actorId);
  }

  @Post(':projectId/archive')
  @HttpCode(200)
  @ApiParam(workspaceIdParam)
  @ApiParam(projectIdParam)
  @ApiOkResponse({ type: WorkspaceProjectDto })
  @ApiForbiddenResponse({ type: AuthErrorDto })
  @ApiNotFoundResponse({ type: AuthErrorDto })
  archiveProject(
    @Param('workspaceId', ParseUUIDPipe) workspaceId: string,
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @WorkspaceActor() actorId: string,
  ) {
    return this.projects.setArchived(workspaceId, projectId, actorId, true);
  }

  @Post(':projectId/unarchive')
  @HttpCode(200)
  @ApiParam(workspaceIdParam)
  @ApiParam(projectIdParam)
  @ApiOkResponse({ type: WorkspaceProjectDto })
  @ApiForbiddenResponse({ type: AuthErrorDto })
  @ApiNotFoundResponse({ type: AuthErrorDto })
  unarchiveProject(
    @Param('workspaceId', ParseUUIDPipe) workspaceId: string,
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @WorkspaceActor() actorId: string,
  ) {
    return this.projects.setArchived(workspaceId, projectId, actorId, false);
  }

  @Get(':projectId/members')
  @ApiParam(workspaceIdParam)
  @ApiParam(projectIdParam)
  @ApiOkResponse({ type: [ProjectMemberDto] })
  @ApiNotFoundResponse({ type: AuthErrorDto })
  listMembers(
    @Param('workspaceId', ParseUUIDPipe) workspaceId: string,
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @WorkspaceActor() actorId: string,
  ) {
    return this.projects.listMembers(workspaceId, projectId, actorId);
  }

  @Post(':projectId/members')
  @ApiParam(workspaceIdParam)
  @ApiParam(projectIdParam)
  @ApiCreatedResponse({ type: ProjectMemberDto })
  @ApiBadRequestResponse({ type: AuthErrorDto })
  @ApiForbiddenResponse({ type: AuthErrorDto })
  @ApiNotFoundResponse({ type: AuthErrorDto })
  @ApiConflictResponse({ type: AuthErrorDto })
  addMember(
    @Param('workspaceId', ParseUUIDPipe) workspaceId: string,
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @WorkspaceActor() actorId: string,
    @Body() dto: AddProjectMemberDto,
  ) {
    return this.projects.addMember(workspaceId, projectId, actorId, dto);
  }

  @Patch(':projectId/members/:userId')
  @ApiParam(workspaceIdParam)
  @ApiParam(projectIdParam)
  @ApiParam(userIdParam)
  @ApiOkResponse({ type: ProjectMemberDto })
  @ApiBadRequestResponse({ type: AuthErrorDto })
  @ApiForbiddenResponse({ type: AuthErrorDto })
  @ApiNotFoundResponse({ type: AuthErrorDto })
  @ApiConflictResponse({ type: AuthErrorDto })
  updateMemberRole(
    @Param('workspaceId', ParseUUIDPipe) workspaceId: string,
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Param('userId', ParseUUIDPipe) userId: string,
    @WorkspaceActor() actorId: string,
    @Body() dto: UpdateProjectMemberRoleDto,
  ) {
    return this.projects.updateMemberRole(workspaceId, projectId, actorId, userId, dto);
  }

  @Delete(':projectId/members/:userId')
  @HttpCode(204)
  @ApiParam(workspaceIdParam)
  @ApiParam(projectIdParam)
  @ApiParam(userIdParam)
  @ApiNoContentResponse()
  @ApiForbiddenResponse({ type: AuthErrorDto })
  @ApiNotFoundResponse({ type: AuthErrorDto })
  @ApiConflictResponse({ type: AuthErrorDto })
  removeMember(
    @Param('workspaceId', ParseUUIDPipe) workspaceId: string,
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Param('userId', ParseUUIDPipe) userId: string,
    @WorkspaceActor() actorId: string,
  ) {
    return this.projects.removeMember(workspaceId, projectId, actorId, userId);
  }

  @Post(':projectId/ownership/transfer')
  @HttpCode(200)
  @ApiParam(workspaceIdParam)
  @ApiParam(projectIdParam)
  @ApiOkResponse({ type: WorkspaceProjectDto })
  @ApiBadRequestResponse({ type: AuthErrorDto })
  @ApiForbiddenResponse({ type: AuthErrorDto })
  @ApiNotFoundResponse({ type: AuthErrorDto })
  @ApiConflictResponse({ type: AuthErrorDto })
  transferOwnership(
    @Param('workspaceId', ParseUUIDPipe) workspaceId: string,
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @WorkspaceActor() actorId: string,
    @Body() dto: TransferProjectOwnershipDto,
  ) {
    return this.projects.transferOwnership(workspaceId, projectId, actorId, dto);
  }
}

@ApiTags('projects')
@ApiCookieAuth(AUTH_ACCESS_COOKIE)
@ApiUnauthorizedResponse({ type: AuthErrorDto })
@Controller('projects')
@UseGuards(WorkspaceSessionGuard)
export class OwnedProjectsController {
  constructor(private readonly projects: ProjectsService) {}

  @Get('owned')
  @ApiOkResponse({ type: [OwnedProjectDto] })
  listOwnedProjects(@WorkspaceActor() actorId: string) {
    return this.projects.listOwnedProjects(actorId);
  }
}
