import { UpdateWorkspaceMemberRoleDtoRole } from '@packages/api';
import { z } from 'zod';

export const workspaceFields = z.object({
  // PostgreSQL counts Unicode code points. Match the NestJS request validation.
  name: z
    .string()
    .trim()
    .regex(/^[^\u0000\uD800-\uDFFF]{1,150}$/u),
  slug: z
    .string()
    .trim()
    .min(1)
    .max(150)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
});

export const workspaceRole = z.enum(UpdateWorkspaceMemberRoleDtoRole);
export const invitationToken = z.string().regex(/^[A-Za-z0-9_-]{43}$/);
