import { Module } from '@nestjs/common';

import { AuthModule } from '../auth/auth.module';
import { PrismaModule } from '../prisma.module';
import { WorkspacesModule } from '../workspaces/workspaces.module';
import { ProjectAccessService } from './project-access.service';
import { OwnedProjectsController, ProjectsController } from './projects.controller';
import { ProjectsService } from './projects.service';

@Module({
  imports: [AuthModule, PrismaModule, WorkspacesModule],
  controllers: [ProjectsController, OwnedProjectsController],
  providers: [ProjectAccessService, ProjectsService],
  exports: [ProjectAccessService],
})
export class ProjectsModule {}
