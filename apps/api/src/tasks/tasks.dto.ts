import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  Max,
  MaxLength,
  Matches,
  Min,
  ValidateNested,
} from 'class-validator';

export const TASK_PRIORITIES = ['low', 'medium', 'high'] as const;
export type TaskPriority = (typeof TASK_PRIORITIES)[number];
export const TASK_DUE_DATE_FILTERS = ['overdue', 'today', 'week', 'later', 'none'] as const;
export type TaskDueDateFilter = (typeof TASK_DUE_DATE_FILTERS)[number];
export const TASK_BOARD_SORTS = [
  'position',
  'title',
  'priority',
  'dueDate',
  'createdAt',
  'updatedAt',
] as const;
export type TaskBoardSort = (typeof TASK_BOARD_SORTS)[number];
export const TASK_SORT_ORDERS = ['asc', 'desc'] as const;
export type TaskSortOrder = (typeof TASK_SORT_ORDERS)[number];

const TASK_DATE = /^\d{4}-\d{2}-\d{2}$/;

function trim({ value }: { value: unknown }) {
  return typeof value === 'string' ? value.trim() : value;
}

export class TaskChecklistInputDto {
  @ApiProperty({ minLength: 1, maxLength: 255 })
  @Transform(trim)
  @IsString()
  @Length(1, 255)
  title: string;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  done?: boolean;
}

export class CreateTaskDto {
  @ApiProperty({ minLength: 1, maxLength: 255 })
  @Transform(trim)
  @IsString()
  @Length(1, 255)
  title: string;

  @ApiPropertyOptional({ type: String, maxLength: 2000, nullable: true })
  @IsOptional()
  @Transform(trim)
  @IsString()
  @Length(0, 2000)
  description?: string | null;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  statusId?: string;

  @ApiPropertyOptional({ enum: TASK_PRIORITIES })
  @IsOptional()
  @IsIn([...TASK_PRIORITIES])
  priority?: TaskPriority;

  @ApiPropertyOptional({ type: String, format: 'uuid', nullable: true })
  @IsOptional()
  @IsUUID()
  assigneeId?: string | null;

  @ApiPropertyOptional({ type: String, format: 'date', nullable: true })
  @IsOptional()
  @Matches(TASK_DATE)
  dueDate?: string | null;

  @ApiPropertyOptional({ type: [String], format: 'uuid' })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(50)
  @IsUUID('4', { each: true })
  tagIds?: string[];

  @ApiPropertyOptional({ type: [TaskChecklistInputDto] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(50)
  @ValidateNested({ each: true })
  @Type(() => TaskChecklistInputDto)
  checklist?: TaskChecklistInputDto[];

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isBlocked?: boolean;

  @ApiPropertyOptional({ type: String, maxLength: 500, nullable: true })
  @IsOptional()
  @Transform(trim)
  @IsString()
  @Length(0, 500)
  blockedReason?: string | null;
}

export class UpdateTaskDto extends PartialType(CreateTaskDto) {}

export class MoveTaskDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  statusId: string;

  @ApiProperty({ type: 'integer', minimum: 0 })
  @IsInt()
  @Min(0)
  position: number;

  @ApiProperty({ type: 'integer', minimum: 1 })
  @IsInt()
  @Min(1)
  expectedVersion: number;
}

export class TransferTaskDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  targetProjectId: string;

  @ApiPropertyOptional({ default: false, description: 'Create a copy instead of moving the task' })
  @IsOptional()
  @IsBoolean()
  copy?: boolean;
}

export class BoardTasksQueryDto {
  @ApiPropertyOptional({ maxLength: 255, description: 'Case-insensitive task title search' })
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(255)
  search?: string;

  @ApiPropertyOptional({
    description: 'Comma-separated assignee ids; use __unassigned__ for tasks without an assignee',
  })
  @IsOptional()
  @IsString()
  @MaxLength(4000)
  assignees?: string;

  @ApiPropertyOptional({
    description: 'Comma-separated priorities: low, medium, high',
  })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  priorities?: string;

  @ApiPropertyOptional({
    description: 'Comma-separated due date filters: overdue, today, week, later, none',
  })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  dueDates?: string;

  @ApiPropertyOptional({ description: 'Comma-separated task tag ids' })
  @IsOptional()
  @IsString()
  @MaxLength(4000)
  tags?: string;

  @ApiPropertyOptional({ enum: TASK_BOARD_SORTS, default: 'position' })
  @IsOptional()
  @IsIn(TASK_BOARD_SORTS)
  sort?: TaskBoardSort;

  @ApiPropertyOptional({ enum: TASK_SORT_ORDERS, default: 'asc' })
  @IsOptional()
  @IsIn(TASK_SORT_ORDERS)
  order?: TaskSortOrder;

  @ApiPropertyOptional({ type: 'integer', minimum: 1, default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @ApiPropertyOptional({ type: 'integer', minimum: 1, maximum: 100, default: 50 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  pageSize?: number;
}

export class BoardColumnInputDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  id?: string;

  @ApiProperty({ minLength: 1, maxLength: 50 })
  @Transform(trim)
  @IsString()
  @Length(1, 50)
  title: string;
}

export class UpdateBoardColumnsDto {
  @ApiProperty({ type: [BoardColumnInputDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(50)
  @ValidateNested({ each: true })
  @Type(() => BoardColumnInputDto)
  columns: BoardColumnInputDto[];
}

export class CreateTaskTagDto {
  @ApiProperty({ minLength: 1, maxLength: 50 })
  @Transform(trim)
  @IsString()
  @Length(1, 50)
  name: string;
}

export class TaskUserDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty()
  username: string;

  @ApiProperty({ type: String, nullable: true })
  avatarUrl: string | null;
}

export class TaskTagDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty({ type: String, nullable: true })
  key: string | null;

  @ApiProperty()
  name: string;
}

export class TaskChecklistItemDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty()
  title: string;

  @ApiProperty()
  done: boolean;
}

export class TaskAttachmentDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty()
  name: string;

  @ApiProperty({ type: 'integer', minimum: 0 })
  size: number;

  @ApiProperty()
  mimeType: string;

  @ApiProperty({ format: 'uuid' })
  uploadedBy: string;

  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  createdAt: string | null;
}

export class TaskStatusDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty({ type: String, nullable: true })
  key: string | null;

  @ApiProperty()
  name: string;

  @ApiProperty({ type: 'integer', minimum: 0 })
  position: number;

  @ApiProperty()
  isDefault: boolean;

  @ApiProperty({ type: 'integer', minimum: 0 })
  taskCount: number;
}

export class TaskDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty({ format: 'uuid' })
  projectId: string;

  @ApiProperty({ format: 'uuid' })
  statusId: string;

  @ApiProperty()
  title: string;

  @ApiProperty({ type: String, nullable: true })
  description: string | null;

  @ApiProperty({ enum: TASK_PRIORITIES })
  priority: TaskPriority;

  @ApiProperty({ type: String, format: 'date', nullable: true })
  dueDate: string | null;

  @ApiProperty({ type: 'integer', minimum: 0 })
  position: number;

  @ApiProperty()
  isBlocked: boolean;

  @ApiProperty({ type: String, nullable: true })
  blockedReason: string | null;

  @ApiProperty({ format: 'uuid' })
  createdBy: string;

  @ApiProperty({ type: String, format: 'uuid', nullable: true })
  assigneeId: string | null;

  @ApiProperty({ type: TaskUserDto, nullable: true })
  assignee: TaskUserDto | null;

  @ApiProperty({ type: TaskUserDto })
  creator: TaskUserDto;

  @ApiProperty({ type: [TaskTagDto] })
  tags: TaskTagDto[];

  @ApiProperty({ type: [TaskChecklistItemDto] })
  checklist: TaskChecklistItemDto[];

  @ApiProperty({ type: [TaskAttachmentDto] })
  attachments: TaskAttachmentDto[];

  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  createdAt: string | null;

  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  updatedAt: string | null;
}

export class TaskWorkspaceRefDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty()
  name: string;

  @ApiProperty()
  slug: string;
}

export class TaskProjectRefDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty()
  name: string;
}

export class TaskStatusRefDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty({ type: String, nullable: true })
  key: string | null;

  @ApiProperty()
  name: string;
}

export class MyWorkTaskDto extends TaskDto {
  @ApiProperty({ type: TaskStatusRefDto })
  status: TaskStatusRefDto;

  @ApiProperty({ type: TaskWorkspaceRefDto })
  workspace: TaskWorkspaceRefDto;

  @ApiProperty({ type: TaskProjectRefDto })
  project: TaskProjectRefDto;
}

export class BoardDto {
  @ApiProperty({ type: 'integer', minimum: 1 })
  version: number;

  @ApiProperty({ type: [TaskStatusDto] })
  columns: TaskStatusDto[];

  @ApiProperty({ type: [TaskDto] })
  tasks: TaskDto[];

  @ApiProperty({ type: [TaskTagDto] })
  tags: TaskTagDto[];

  @ApiProperty({ type: 'integer', minimum: 0 })
  total: number;

  @ApiProperty({ type: 'integer', minimum: 1 })
  page: number;

  @ApiProperty({ type: 'integer', minimum: 1 })
  pageSize: number;

  @ApiProperty({ type: 'integer', minimum: 1 })
  totalPages: number;
}
