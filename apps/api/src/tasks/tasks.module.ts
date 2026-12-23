import { Module } from '@nestjs/common';

import { AuthModule } from '../auth/auth.module';
import { PrismaModule } from '../prisma.module';
import { ProjectsModule } from '../projects/projects.module';
import { StorageModule } from '../storage.module';
import { WorkspacesModule } from '../workspaces/workspaces.module';
import { MyWorkController } from './my-work.controller';
import { TaskAttachmentsController } from './task-attachments.controller';
import { TasksController } from './tasks.controller';
import { TasksService } from './tasks.service';

@Module({
  imports: [AuthModule, PrismaModule, ProjectsModule, StorageModule, WorkspacesModule],
  controllers: [TasksController, TaskAttachmentsController, MyWorkController],
  providers: [TasksService],
})
export class TasksModule {}
