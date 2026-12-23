import { useWorkspacesList, useWorkspacesListProjects } from '@packages/api';
import {
  Boxes,
  Check,
  ChevronsUpDown,
  Folder,
  Hash,
  Info,
  Layers,
  ListTodo,
  SquareKanban,
} from 'lucide-react';
import { useParams, usePathname } from 'next/navigation';
import Link from 'next/link';

import { PREVIEW_CHATS, ROUTES } from '@/shared/config';
import { useI18n } from '@/shared/i18n';
import { Accordion, DropdownMenu, ErrorState, NavItem, Skeleton } from '@/shared/ui';

interface SidebarProps {
  workspaceId?: string;
  onNavigate?: () => void;
}

const query = { retry: false, staleTime: 30_000 } as const;

export function Sidebar({ workspaceId, onNavigate }: SidebarProps) {
  const { t } = useI18n();
  const pathname = usePathname();
  const workspaces = useWorkspacesList({ query });
  const items = workspaces.data ?? [];
  const current = items.find((item) => item.id === workspaceId) ?? items[0];

  return (
    <nav aria-label={t.shell.navigation} className="flex min-h-0 flex-1 flex-col gap-5 p-3">
      <NavItem
        href={ROUTES.MY_WORK}
        onNavigate={onNavigate}
        label={t.myWork.title}
        icon={ListTodo}
        active={pathname === ROUTES.MY_WORK}
      />
      {workspaces.isPending || workspaces.isError ? (
        <NavigationStatus error={workspaces.isError} retry={() => void workspaces.refetch()} />
      ) : current ? (
        <>
          <DropdownMenu
            align="start"
            onSelect={onNavigate}
            trigger={
              <button
                type="button"
                className="flex w-full cursor-pointer items-center gap-3 rounded-xl border bg-card p-3 text-left shadow-xs hover:bg-accent focus-visible:outline-ring"
              >
                <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                  <Boxes aria-hidden className="size-5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold">{current.name}</span>
                  <span className="block truncate text-xs text-muted-foreground">
                    {t.workspaces.roles[current.role]}
                  </span>
                </span>
                <ChevronsUpDown aria-hidden className="size-4 shrink-0 text-muted-foreground" />
              </button>
            }
            items={[
              ...items.map((workspace) => ({
                value: workspace.id,
                href: ROUTES.WORKSPACE(workspace.id),
                label: (
                  <span className="flex w-52 min-w-0 items-center justify-between gap-2">
                    <span className="truncate">{workspace.name}</span>
                    {workspace.id === current.id && (
                      <Check aria-hidden className="size-4 shrink-0 text-primary" />
                    )}
                  </span>
                ),
              })),
              {
                value: 'info',
                href: ROUTES.WORKSPACE(current.id),
                label: t.shell.workspaceInfo,
                icon: Info,
                separator: true,
              },
              { value: 'all', href: ROUTES.WORKSPACES, label: t.shell.allWorkspaces, icon: Layers },
            ]}
          />
          <ProjectList key={current.id} workspaceId={current.id} onNavigate={onNavigate} />
        </>
      ) : (
        <>
          <Link
            href={ROUTES.WORKSPACES}
            onNavigate={onNavigate}
            className="flex items-center gap-2 rounded-lg border bg-card p-3 text-sm font-medium hover:bg-accent"
          >
            <Layers aria-hidden className="size-4" /> {t.workspaces.title}
          </Link>
          <p className="px-3 text-sm text-muted-foreground">{t.workspaces.empty}</p>
        </>
      )}
    </nav>
  );
}

function ProjectList({ workspaceId, onNavigate }: SidebarProps & { workspaceId: string }) {
  const { t } = useI18n();
  const { projectId, chatId } = useParams<{ projectId?: string; chatId?: string }>() ?? {};
  const projects = useWorkspacesListProjects(workspaceId, undefined, { query });

  return (
    <div className="min-h-0 space-y-2 overflow-y-auto">
      <h2 className="px-3 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
        {t.workspaces.projects}
      </h2>
      {projects.isPending || projects.isError ? (
        <NavigationStatus error={projects.isError} retry={() => void projects.refetch()} />
      ) : projects.data.length === 0 ? (
        <p className="px-3 py-2 text-sm text-muted-foreground">{t.workspaces.noProjects}</p>
      ) : (
        projects.data.map((project, index) => (
          <Accordion
            key={project.id}
            variant="sidebar"
            defaultOpen={projectId ? projectId === project.id : index === 0}
            title={
              <span className="flex min-w-0 items-center gap-2">
                <Folder aria-hidden className="size-4 shrink-0 text-muted-foreground" />
                <span className="truncate">{project.name}</span>
              </span>
            }
          >
            <NavItem
              href={ROUTES.PROJECT_TASKS(workspaceId, project.id)}
              onNavigate={onNavigate}
              label={t.shell.tasks}
              icon={SquareKanban}
              active={projectId === project.id && !chatId}
            />
            {PREVIEW_CHATS.map((chat) => (
              <NavItem
                key={chat}
                href={ROUTES.CHAT(workspaceId, project.id, chat)}
                onNavigate={onNavigate}
                label={t.shell.chats[chat]}
                icon={Hash}
                active={projectId === project.id && chatId === chat}
              />
            ))}
          </Accordion>
        ))
      )}
    </div>
  );
}

function NavigationStatus({ error, retry }: { error: boolean; retry: () => void }) {
  const { t } = useI18n();
  return error ? (
    <ErrorState message={t.workspaces.errors.load} retryLabel={t.auth.retry} onRetry={retry} />
  ) : (
    <div role="status" className="space-y-3">
      <span className="sr-only">{t.workspaces.loading}</span>
      <Skeleton className="h-12" />
      <Skeleton className="w-2/3" />
      <Skeleton className="w-1/2" />
    </div>
  );
}
