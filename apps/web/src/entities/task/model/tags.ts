import type { Dictionary } from '@/shared/i18n';

import { TASK_TAGS } from './types';

export function getTaskTagLabel(tag: string, copy: Dictionary['desk']): string {
  const defaultTag = TASK_TAGS.find((item) => item === tag);
  return defaultTag ? copy.tags[defaultTag] : tag;
}
