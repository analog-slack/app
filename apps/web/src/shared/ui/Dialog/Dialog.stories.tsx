import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { Button } from '../Button/Button';
import { InlineError } from '../InlineError/InlineError';
import { Dialog } from './Dialog';

const meta = {
  title: 'Shared/Navigation/Dialog',
  component: Dialog,
  args: {
    trigger: <Button>Открыть</Button>,
    title: 'Удалить файл?',
    description: 'Файл будет удалён для всех участников.',
    cancelLabel: 'Отмена',
    confirmLabel: 'Удалить',
    variant: 'destructive',
    onConfirm: () => {},
  },
} satisfies Meta<typeof Dialog>;

export default meta;

type Story = StoryObj<typeof meta>;
export const Default: Story = {};
export const Loading: Story = { args: { loading: true } };
export const Disabled: Story = { args: { trigger: <Button disabled>Открыть</Button> } };
export const WithError: Story = {
  args: { children: <InlineError>Не удалось удалить файл</InlineError> },
};
