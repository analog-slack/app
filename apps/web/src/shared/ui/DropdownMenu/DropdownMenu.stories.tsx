import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { pending, failed } from '../story-states';
import { Button } from '../Button/Button';
import { DropdownMenu } from './DropdownMenu';

const meta = {
  title: 'Shared/Navigation/DropdownMenu',
  component: DropdownMenu,
  args: {
    trigger: <Button variant="outline">Действия</Button>,
    items: [
      { label: 'Изменить', value: 'edit' },
      { label: 'Удалить', value: 'delete', variant: 'destructive' },
    ],
    onSelect: () => {},
  },
} satisfies Meta<typeof DropdownMenu>;

export default meta;

type Story = StoryObj<typeof meta>;
export const Default: Story = {};
export const Loading: Story = { decorators: [pending] };
export const Disabled: Story = { args: { trigger: <Button disabled>Действия</Button> } };
export const WithError: Story = { decorators: [failed] };
