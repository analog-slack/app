import { AUTH_ACCESS_COOKIE } from '@app/shared';
import {
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  StreamableFile,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiBadRequestResponse,
  ApiBody,
  ApiConflictResponse,
  ApiConsumes,
  ApiCookieAuth,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiParam,
  ApiResponse,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';

import { AuthErrorDto } from '../auth/auth.dto';
import { WorkspaceActor, WorkspaceSessionGuard } from '../workspaces/workspace-session.guard';
import { TASK_ATTACHMENT_MAX_BYTES } from './defaults';
import { TaskAttachmentDto } from './tasks.dto';
import { TasksService, type TaskUploadFile } from './tasks.service';

@ApiTags('tasks')
@ApiCookieAuth(AUTH_ACCESS_COOKIE)
@ApiUnauthorizedResponse({ type: AuthErrorDto })
@Controller('workspaces')
@UseGuards(WorkspaceSessionGuard)
export class TaskAttachmentsController {
  constructor(private readonly tasks: TasksService) {}

  @Post(':workspaceId/projects/:projectId/tasks/:taskId/attachments')
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: { file: { type: 'string', format: 'binary' } },
      required: ['file'],
    },
  })
  @ApiParam({ name: 'workspaceId', schema: { type: 'string', format: 'uuid' } })
  @ApiParam({ name: 'projectId', schema: { type: 'string', format: 'uuid' } })
  @ApiParam({ name: 'taskId', schema: { type: 'string', format: 'uuid' } })
  @ApiCreatedResponse({ type: TaskAttachmentDto })
  @ApiBadRequestResponse({ type: AuthErrorDto })
  @ApiForbiddenResponse({ type: AuthErrorDto })
  @ApiNotFoundResponse({ type: AuthErrorDto })
  @ApiConflictResponse({ type: AuthErrorDto })
  @ApiResponse({ status: 413, type: AuthErrorDto })
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: TASK_ATTACHMENT_MAX_BYTES, files: 1 },
    }),
  )
  uploadAttachment(
    @Param('workspaceId', ParseUUIDPipe) workspaceId: string,
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Param('taskId', ParseUUIDPipe) taskId: string,
    @WorkspaceActor() actorId: string,
    @UploadedFile() file: TaskUploadFile | undefined,
  ) {
    return this.tasks.uploadAttachment(workspaceId, projectId, taskId, actorId, file);
  }

  @Get(':workspaceId/projects/:projectId/tasks/:taskId/attachments/:attachmentId')
  @ApiParam({ name: 'workspaceId', schema: { type: 'string', format: 'uuid' } })
  @ApiParam({ name: 'projectId', schema: { type: 'string', format: 'uuid' } })
  @ApiParam({ name: 'taskId', schema: { type: 'string', format: 'uuid' } })
  @ApiParam({ name: 'attachmentId', schema: { type: 'string', format: 'uuid' } })
  @ApiOkResponse({ schema: { type: 'string', format: 'binary' } })
  @ApiBadRequestResponse({ type: AuthErrorDto })
  @ApiNotFoundResponse({ type: AuthErrorDto })
  async downloadAttachment(
    @Param('workspaceId', ParseUUIDPipe) workspaceId: string,
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Param('taskId', ParseUUIDPipe) taskId: string,
    @Param('attachmentId', ParseUUIDPipe) attachmentId: string,
    @WorkspaceActor() actorId: string,
  ) {
    const { attachment, data } = await this.tasks.downloadAttachment(
      workspaceId,
      projectId,
      taskId,
      attachmentId,
      actorId,
    );
    return new StreamableFile(data, {
      type: attachment.mimeType,
      disposition: `attachment; filename*=UTF-8''${encodeURIComponent(attachment.name)}`,
      length: data.length,
    });
  }

  @Delete(':workspaceId/projects/:projectId/tasks/:taskId/attachments/:attachmentId')
  @HttpCode(204)
  @ApiParam({ name: 'workspaceId', schema: { type: 'string', format: 'uuid' } })
  @ApiParam({ name: 'projectId', schema: { type: 'string', format: 'uuid' } })
  @ApiParam({ name: 'taskId', schema: { type: 'string', format: 'uuid' } })
  @ApiParam({ name: 'attachmentId', schema: { type: 'string', format: 'uuid' } })
  @ApiNoContentResponse()
  @ApiBadRequestResponse({ type: AuthErrorDto })
  @ApiForbiddenResponse({ type: AuthErrorDto })
  @ApiNotFoundResponse({ type: AuthErrorDto })
  removeAttachment(
    @Param('workspaceId', ParseUUIDPipe) workspaceId: string,
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Param('taskId', ParseUUIDPipe) taskId: string,
    @Param('attachmentId', ParseUUIDPipe) attachmentId: string,
    @WorkspaceActor() actorId: string,
  ) {
    return this.tasks.removeAttachment(workspaceId, projectId, taskId, attachmentId, actorId);
  }
}
