'use client';

import { Hash, MessagesSquare } from 'lucide-react';

import type { PREVIEW_CHATS } from '@/shared/config';
import { useI18n } from '@/shared/i18n';

export function ChatPage({ chat }: { chat: (typeof PREVIEW_CHATS)[number] }) {
  const { t } = useI18n();
  return (
    <section className="flex min-h-full flex-col" aria-labelledby="chat-title">
      <h1
        id="chat-title"
        className="flex items-center gap-2 border-b bg-card px-6 py-4 font-display text-lg font-semibold"
      >
        <Hash aria-hidden className="size-5 text-muted-foreground" />
        {t.shell.chats[chat]}
      </h1>
      <div className="m-auto flex flex-col items-center gap-4 p-6 text-center text-muted-foreground">
        <span className="rounded-2xl bg-secondary p-4 text-primary">
          <MessagesSquare aria-hidden className="size-8" />
        </span>
        <p>{t.shell.chatPlaceholder}</p>
      </div>
    </section>
  );
}
