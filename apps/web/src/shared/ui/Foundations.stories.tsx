import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpDown,
  ArrowUpRight,
  AtSign,
  Bell,
  BellOff,
  Bold,
  Bookmark,
  Boxes,
  CalendarDays,
  Check,
  CheckCheck,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  CircleAlert,
  CircleCheck,
  CircleUserRound,
  Clock3,
  Code,
  Copy,
  Download,
  Ellipsis,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  Flag,
  Folder,
  GitMerge,
  GitPullRequest,
  Globe,
  GripVertical,
  Hash,
  Image,
  Info,
  Italic,
  Link,
  List,
  ListChecks,
  ListOrdered,
  LoaderCircle,
  Lock,
  MessageSquare,
  MessagesSquare,
  Mic,
  MicOff,
  Minus,
  MonitorUp,
  Moon,
  Paperclip,
  Pencil,
  PhoneOff,
  Pin,
  Plus,
  Quote,
  Reply,
  RotateCw,
  Search,
  Send,
  Settings,
  SlidersHorizontal,
  Smile,
  Sparkles,
  SquareCheck,
  SquareKanban,
  Strikethrough,
  Sun,
  Trash2,
  TriangleAlert,
  Underline,
  Upload,
  UserPlus,
  UserRound,
  Users,
  X,
} from 'lucide-react';

const meta = {
  title: 'Shared/Foundations',
  parameters: { controls: { disable: true } },
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

const palette = {
  background: 'bg-background',
  foreground: 'bg-foreground',
  card: 'bg-card',
  'card-foreground': 'bg-card-foreground',
  muted: 'bg-muted',
  'muted-foreground': 'bg-muted-foreground',
  primary: 'bg-primary',
  'primary-foreground': 'bg-primary-foreground',
  secondary: 'bg-secondary',
  'secondary-foreground': 'bg-secondary-foreground',
  accent: 'bg-accent',
  'accent-foreground': 'bg-accent-foreground',
  destructive: 'bg-destructive',
  border: 'bg-border',
  input: 'bg-input',
  ring: 'bg-ring',
};
export const Colors: Story = {
  render: () => (
    <ul className="grid grid-cols-2 gap-4 sm:grid-cols-4">
      {Object.entries(palette).map(([role, background]) => (
        <li key={role} className="overflow-hidden rounded-xl border bg-card">
          <div className={background}>
            <div className="h-20" />
          </div>
          <code className="block p-3 text-xs">{role}</code>
        </li>
      ))}
    </ul>
  ),
};

const styles = [
  ['Geologica · 72/78 · 600', 'font-display text-[72px] leading-[78px] font-semibold'],
  ['Geologica · 60/65 · 600', 'font-display text-[60px] leading-[65px] font-semibold'],
  ['Geologica · 36/45 · 600', 'font-display text-[36px] leading-[45px] font-semibold'],
  ['Geologica · 30/36 · 600', 'font-display text-[30px] leading-[36px] font-semibold'],
  ['Geologica · 24/32 · 600', 'font-display text-[24px] leading-[32px] font-semibold'],
  ['Geologica · 20/28 · 600', 'font-display text-[20px] leading-[28px] font-semibold'],
  ['Geologica · 18/28 · 600', 'font-display text-[18px] leading-[28px] font-semibold'],
  ['Golos Text · 18/29 · 400', 'font-sans text-[18px] leading-[29px] font-normal'],
  ['Golos Text · 16/24 · 400', 'font-sans text-[16px] leading-[24px] font-normal'],
  ['Golos Text · 16/24 · 500', 'font-sans text-[16px] leading-[24px] font-medium'],
  ['Golos Text · 14/20 · 400', 'font-sans text-[14px] leading-[20px] font-normal'],
  ['Golos Text · 14/20 · 500', 'font-sans text-[14px] leading-[20px] font-medium'],
  ['Golos Text · 14/20 · 600', 'font-sans text-[14px] leading-[20px] font-semibold'],
  ['Golos Text · 12/16 · 500', 'font-sans text-[12px] leading-[16px] font-medium'],
  ['Golos Text · 12/16 · 600', 'font-sans text-[12px] leading-[16px] font-semibold'],
];
export const Typography: Story = {
  render: () => (
    <ul className="divide-y">
      {styles.map(([name, style]) => (
        <li key={name} className="grid items-baseline gap-2 py-4 md:grid-cols-[14rem_1fr]">
          <span className="text-sm text-muted-foreground">{name}</span>
          <span className={style}>Команда</span>
        </li>
      ))}
    </ul>
  ),
};

const icons = {
  ArrowLeft,
  ArrowRight,
  ArrowUpDown,
  ArrowUpRight,
  AtSign,
  Bell,
  BellOff,
  Bold,
  Bookmark,
  Boxes,
  CalendarDays,
  Check,
  CheckCheck,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  CircleAlert,
  CircleCheck,
  CircleUserRound,
  Clock3,
  Code,
  Copy,
  Download,
  Ellipsis,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  Flag,
  Folder,
  GitMerge,
  GitPullRequest,
  Globe,
  GripVertical,
  Hash,
  Image,
  Info,
  Italic,
  Link,
  List,
  ListChecks,
  ListOrdered,
  LoaderCircle,
  Lock,
  MessageSquare,
  MessagesSquare,
  Mic,
  MicOff,
  Minus,
  MonitorUp,
  Moon,
  Paperclip,
  Pencil,
  PhoneOff,
  Pin,
  Plus,
  Quote,
  Reply,
  RotateCw,
  Search,
  Send,
  Settings,
  SlidersHorizontal,
  Smile,
  Sparkles,
  SquareCheck,
  SquareKanban,
  Strikethrough,
  Sun,
  Trash2,
  TriangleAlert,
  Underline,
  Upload,
  UserPlus,
  UserRound,
  Users,
  X,
};
export const Icons: Story = {
  render: () => (
    <ul className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-6">
      {Object.entries(icons).map(([name, Icon]) => (
        <li
          key={name}
          className="grid justify-items-center gap-2 rounded-lg border bg-card px-1 py-4 text-xs text-muted-foreground"
        >
          <Icon aria-hidden className="size-5 text-foreground" />
          {name}
        </li>
      ))}
    </ul>
  ),
};
