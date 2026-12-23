import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { type ProjectMemberRole } from '@prisma/client';
import { IsBoolean, IsIn, IsOptional, IsUUID } from 'class-validator';

import { CreateWorkspaceProjectDto } from '../workspaces/workspaces.dto';

export const PROJECT_MEMBER_ROLES = ['owner', 'admin', 'member'] as const;
export const ASSIGNABLE_PROJECT_MEMBER_ROLES = ['admin', 'member'] as const;

export type AssignableProjectMemberRole = (typeof ASSIGNABLE_PROJECT_MEMBER_ROLES)[number];

export class UpdateWorkspaceProjectDto extends PartialType(CreateWorkspaceProjectDto) {}

export class ProjectMemberDto {
  @ApiProperty({ format: 'uuid' })
  userId: string;

  @ApiProperty()
  username: string;

  @ApiProperty({ type: String, nullable: true })
  avatarUrl: string | null;

  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  joinedAt: string | null;

  @ApiProperty({ enum: PROJECT_MEMBER_ROLES })
  role: ProjectMemberRole;
}

export class UpdateProjectMemberRoleDto {
  @ApiProperty({ enum: ASSIGNABLE_PROJECT_MEMBER_ROLES })
  @IsIn(ASSIGNABLE_PROJECT_MEMBER_ROLES)
  role: AssignableProjectMemberRole;
}

export class AddProjectMemberDto extends UpdateProjectMemberRoleDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  userId: string;
}

export class TransferProjectOwnershipDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  userId: string;
}

export class OwnedProjectDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty()
  name: string;

  @ApiProperty({ format: 'uuid' })
  workspaceId: string;

  @ApiProperty()
  workspaceName: string;

  @ApiProperty()
  workspaceSlug: string;
}

export class ListWorkspaceProjectsQueryDto {
  @ApiPropertyOptional({ description: 'Return archived projects instead of active projects' })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) => value === true || value === 'true')
  @IsBoolean()
  archived?: boolean;
}
