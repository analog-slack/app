import { notFound } from 'next/navigation';

import { ChatPage } from '@/pages/chat';
import { PREVIEW_CHATS } from '@/shared/config';

export default async function ChatRoute({ params }: { params: Promise<{ chatId: string }> }) {
  const { chatId } = await params;
  const chat = PREVIEW_CHATS.find((key) => key === chatId);
  if (!chat) notFound();
  return <ChatPage chat={chat} />;
}
