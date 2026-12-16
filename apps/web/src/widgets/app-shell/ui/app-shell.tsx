'use client';

import * as Dialog from '@radix-ui/react-dialog';
import { Menu, X } from 'lucide-react';
import { useParams } from 'next/navigation';
import { useState, type ReactNode } from 'react';

import { AccountMenu, AuthHeader } from '@/features/auth';
import { useI18n } from '@/shared/i18n';
import { IconButton } from '@/shared/ui';

import { Sidebar } from './sidebar';

export function AppShell({ children }: { children: ReactNode }) {
  const { id } = useParams<{ id?: string }>() ?? {};
  // Keep the last workspace when visiting routes without a workspace id.
  const [workspaceId, setWorkspaceId] = useState(id);
  if (id && id !== workspaceId) setWorkspaceId(id);

  return (
    <div className="flex h-dvh flex-col">
      <AuthHeader
        navigation={<MobileNavigation workspaceId={workspaceId} />}
        account={<AccountMenu />}
      />
      <div className="flex min-h-0 flex-1">
        <aside className="hidden w-64 shrink-0 flex-col border-r bg-muted/40 md:flex lg:w-72">
          <Sidebar workspaceId={workspaceId} />
        </aside>
        <main className="min-w-0 flex-1 overflow-y-auto">{children}</main>
      </div>
    </div>
  );
}

function MobileNavigation({ workspaceId }: { workspaceId?: string }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger asChild>
        <IconButton className="md:hidden" label={t.shell.navigation} icon={Menu} />
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-foreground/30" />
        <Dialog.Content
          aria-describedby={undefined}
          className="fixed inset-y-0 left-0 z-40 flex w-80 max-w-[90vw] flex-col bg-background shadow-xl"
        >
          <div className="flex items-center justify-between border-b py-2 pr-3 pl-5">
            <Dialog.Title className="font-display font-medium">{t.shell.navigation}</Dialog.Title>
            <Dialog.Close asChild>
              <IconButton icon={X} label={t.workspaces.close} />
            </Dialog.Close>
          </div>
          <Sidebar workspaceId={workspaceId} onNavigate={() => setOpen(false)} />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
