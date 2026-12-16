import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { Check, Hash, Plus, Search, Users } from 'lucide-react';
import { useState } from 'react';
import { useGlobals } from 'storybook/preview-api';
import { APP_NAME, ROUTES } from '@/shared/config';
import {
  Avatar,
  Badge,
  Button,
  Card,
  Counter,
  EmptyState,
  ListItem,
  Mark,
  NavItem,
  Presence,
  SearchField,
  Select,
  Switch,
  TextField,
  ThemeToggle,
  UnreadDivider,
} from './index';

const meta = {
  title: 'Shared/Overview',
  parameters: { controls: { disable: true }, layout: 'fullscreen' },
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

const members = [
  { name: 'Анна Громова', role: 'Дизайнер', online: true },
  { name: 'Павел Орлов', role: 'Разработчик', online: false },
  { name: 'Елена Карпова', role: 'Аналитик', online: true },
];
export const Overview: Story = {
  name: 'Taskroom',
  render: function Render() {
    const [globals, update] = useGlobals();
    const [search, setSearch] = useState('');
    const [name, setName] = useState('Интерфейсы');
    const [saved, setSaved] = useState(false);
    const [notify, setNotify] = useState(true);
    const [access, setAccess] = useState('team');
    const visible = members.filter((person) =>
      person.name.toLowerCase().includes(search.trim().toLowerCase()),
    );
    return (
      <main className="mx-auto max-w-5xl space-y-6 px-5 py-8 sm:px-10 sm:py-12">
        <header className="flex items-center justify-between border-b pb-5">
          <div className="flex items-center gap-2 font-display text-lg font-semibold">
            <Mark />
            {APP_NAME}
          </div>
          <ThemeToggle
            label="Сменить тему"
            onToggle={() => update({ theme: globals.theme === 'dark' ? 'light' : 'dark' })}
          />
        </header>
        <h1 className="font-display text-3xl font-semibold tracking-tight">
          Компоненты интерфейса
        </h1>
        <div className="grid gap-5 md:grid-cols-2">
          <Card className="space-y-5 sm:p-6">
            <h2 className="font-display text-xl font-semibold">Поля и действия</h2>
            <TextField
              label="Название"
              value={name}
              onChange={(value) => {
                setName(value);
                setSaved(false);
              }}
              error={name.trim() ? undefined : 'Введите название'}
            />
            <Select
              label="Доступ"
              value={access}
              onChange={(value) => {
                setAccess(value);
                setSaved(false);
              }}
            >
              <option value="team">Вся команда</option>
              <option value="private">Только я</option>
            </Select>
            <Switch
              label="Получать уведомления"
              checked={notify}
              onChange={(value) => {
                setNotify(value);
                setSaved(false);
              }}
            />
            <div className="flex flex-wrap gap-2 border-t pt-5">
              <Button
                icon={saved ? Check : Plus}
                disabled={!name.trim() || saved}
                onClick={() => setSaved(true)}
              >
                {saved ? 'Сохранено' : 'Сохранить'}
              </Button>
              <Button
                variant="outline"
                onClick={() => {
                  setName('Интерфейсы');
                  setNotify(true);
                  setAccess('team');
                  setSaved(false);
                }}
              >
                Сбросить
              </Button>
            </div>
          </Card>
          <Card className="space-y-5 sm:p-6">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-semibold">Списки и статусы</h2>
              <Badge>
                {visible.length} из {members.length}
              </Badge>
            </div>
            <SearchField
              label="Поиск"
              placeholder="Имя участника"
              value={search}
              onChange={setSearch}
            />
            {visible.length ? (
              <ul>
                {visible.map((person) => (
                  <ListItem
                    key={person.name}
                    title={person.name}
                    description={person.role}
                    leading={
                      <Avatar
                        name={person.name}
                        presence={
                          <Presence
                            label={person.online ? 'В сети' : 'Не в сети'}
                            variant={person.online ? 'online' : 'offline'}
                          />
                        }
                      />
                    }
                  />
                ))}
              </ul>
            ) : (
              <EmptyState
                icon={Search}
                title="Никого не нашли"
                action={
                  <Button variant="secondary" onClick={() => setSearch('')}>
                    Очистить поиск
                  </Button>
                }
              />
            )}
          </Card>
        </div>
        <Card className="grid gap-4 sm:grid-cols-2 sm:items-center">
          <nav aria-label="Пример навигации">
            <NavItem
              active
              href={ROUTES.HOME}
              label="Общий"
              icon={Hash}
              trailing={<Counter count={3} />}
            />
            <NavItem href={ROUTES.PROFILE} label="Участники" icon={Users} />
          </nav>
          <div className="grid gap-4">
            <UnreadDivider label="Новые сообщения" />
            <div className="flex flex-wrap justify-center gap-2">
              <Badge>Черновик</Badge>
              <Badge variant="accent">На проверке</Badge>
              <Badge variant="destructive">Заблокировано</Badge>
            </div>
          </div>
        </Card>
      </main>
    );
  },
};
