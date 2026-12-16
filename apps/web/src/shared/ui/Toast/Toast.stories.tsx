import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { pending, inactive } from '../story-states';
import { useState } from 'react';
import { Button } from '../Button/Button';
import { Toast } from './Toast';

const meta = {
  title: 'Shared/Feedback/Toast',
  component: Toast,
  args: { title: 'Сохранено', variant: 'success', dismissLabel: 'Закрыть', onDismiss: () => {} },
  render: function Render(args) {
    const [open, setOpen] = useState(true);
    return open ? (
      <Toast {...args} onDismiss={() => setOpen(false)} />
    ) : (
      <Button onClick={() => setOpen(true)}>Показать уведомление</Button>
    );
  },
} satisfies Meta<typeof Toast>;

export default meta;

type Story = StoryObj<typeof meta>;
export const Default: Story = {};
export const Loading: Story = { decorators: [pending] };
export const Disabled: Story = { decorators: [inactive] };
export const WithError: Story = { args: { variant: 'destructive', title: 'Не удалось сохранить' } };
