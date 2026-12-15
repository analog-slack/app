import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { pending, inactive, failed } from '../story-states';
import { Avatar } from '../Avatar/Avatar';
import { Badge } from '../Badge/Badge';
import { ListItem } from './ListItem';

const meta = {
  title: 'Shared/Data/ListItem',
  component: ListItem,
  args: {
    title: 'Анна Громова',
    description: 'Дизайнер',
    leading: <Avatar name="Анна Громова" />,
    trailing: <Badge>Участник</Badge>,
  },
  decorators: [
    (Story) => (
      <ul>
        <Story />
      </ul>
    ),
  ],
} satisfies Meta<typeof ListItem>;

export default meta;

type Story = StoryObj<typeof meta>;
export const Default: Story = {};
export const Loading: Story = { decorators: [pending] };
export const Disabled: Story = { decorators: [inactive] };
export const WithError: Story = { decorators: [failed] };
