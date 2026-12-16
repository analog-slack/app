import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { pending, inactive, failed } from '../story-states';
import { ROUTES } from '@/shared/config';
import { Breadcrumbs } from './Breadcrumbs';

const meta = {
  title: 'Shared/Navigation/Breadcrumbs',
  component: Breadcrumbs,
  args: { label: 'Путь', items: [{ href: ROUTES.HOME, label: 'Главная' }], current: 'Профиль' },
} satisfies Meta<typeof Breadcrumbs>;

export default meta;

type Story = StoryObj<typeof meta>;
export const Default: Story = {};
export const Loading: Story = { decorators: [pending] };
export const Disabled: Story = { decorators: [inactive] };
export const WithError: Story = { decorators: [failed] };
