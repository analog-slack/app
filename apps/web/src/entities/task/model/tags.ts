import type { Dictionary } from '@/shared/i18n';

import { TASK_TAGS, type DefaultTaskTag, type TaskTagOption } from './types';

function isDefaultTaskTag(value: string | null): value is DefaultTaskTag {
  return value !== null && (TASK_TAGS as readonly string[]).includes(value);
}

export function getTaskTagLabel(
  tagId: string,
  copy: Dictionary['desk'],
  tags: readonly TaskTagOption[] = [],
): string {
  const tag = tags.find((item) => item.id === tagId);
  if (tag) return isDefaultTaskTag(tag.key) ? copy.tags[tag.key] : tag.name;
  const defaultTag = TASK_TAGS.find((item) => item === tagId);
  return defaultTag ? copy.tags[defaultTag] : tagId;
}

export function createDefaultTaskTags(): TaskTagOption[] {
  return TASK_TAGS.map((key) => ({ id: key, key, name: key }));
}
