import type { Decorator } from '@storybook/nextjs-vite';
import { InlineError } from './InlineError/InlineError';
import { Skeleton } from './Skeleton/Skeleton';

export const pending: Decorator = () => (
  <div role="status" aria-label="Загрузка">
    <Skeleton className="h-11 w-56" />
  </div>
);
export const inactive: Decorator = (Story) => (
  <div inert className="opacity-50">
    <Story />
  </div>
);
export const failed: Decorator = (Story) => (
  <div className="grid justify-items-start gap-2">
    <Story />
    <InlineError>Не удалось обновить данные</InlineError>
  </div>
);
