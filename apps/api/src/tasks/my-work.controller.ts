import { AUTH_ACCESS_COOKIE } from '@app/shared';
import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiCookieAuth, ApiOkResponse, ApiTags, ApiUnauthorizedResponse } from '@nestjs/swagger';

import { AuthErrorDto } from '../auth/auth.dto';
import { WorkspaceActor, WorkspaceSessionGuard } from '../workspaces/workspace-session.guard';
import { MyWorkTaskDto } from './tasks.dto';
import { TasksService } from './tasks.service';

@ApiTags('tasks')
@ApiCookieAuth(AUTH_ACCESS_COOKIE)
@ApiUnauthorizedResponse({ type: AuthErrorDto })
@Controller('my-work')
@UseGuards(WorkspaceSessionGuard)
export class MyWorkController {
  constructor(private readonly tasks: TasksService) {}

  @Get('tasks')
  @ApiOkResponse({ type: [MyWorkTaskDto] })
  list(@WorkspaceActor() actorId: string) {
    return this.tasks.getMyWork(actorId);
  }
}
