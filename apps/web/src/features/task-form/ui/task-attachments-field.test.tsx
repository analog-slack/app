import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { expect, it, vi } from 'vitest';

import type { TaskAttachment } from '@/entities/task';
import { dictionaries, I18nProvider } from '@/shared/i18n';

import { TaskAttachmentsField } from './task-attachments-field';

const router = vi.hoisted(() => ({ refresh: vi.fn(), replace: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => router }));

const copy = dictionaries.ru.desk.attachments;
const attachments: TaskAttachment[] = [
  { id: 'file-1', name: 'Макет.pdf', size: 2_500_000, mimeType: 'application/pdf' },
];

function AttachmentsHarness() {
  const [value, setValue] = useState<TaskAttachment[]>([]);
  return <TaskAttachmentsField value={value} onChange={setValue} />;
}

function getFileInput(container: HTMLElement): HTMLInputElement {
  const input = container.querySelector('input[type="file"]');
  if (!(input instanceof HTMLInputElement)) throw new Error('File input not found');
  return input;
}

it('adds and removes files with accessible action names', { timeout: 20_000 }, async () => {
  const user = userEvent.setup();
  const { container } = render(
    <I18nProvider initialLocale="ru">
      <AttachmentsHarness />
    </I18nProvider>,
  );

  expect(screen.getByText(copy.empty)).toBeVisible();
  await user.upload(getFileInput(container), [
    new File(['hello'], 'brief.pdf', { type: 'application/pdf' }),
    new File(['image'], 'screen.png', { type: 'image/png' }),
  ]);

  expect(screen.getByText('brief.pdf')).toBeVisible();
  expect(screen.getByText('PDF · 5 Б')).toBeVisible();
  expect(screen.getByText('screen.png')).toBeVisible();

  await user.click(screen.getByRole('button', { name: `${copy.remove}: brief.pdf` }));
  expect(screen.queryByText('brief.pdf')).not.toBeInTheDocument();
  expect(screen.getByText('screen.png')).toBeVisible();

  await user.click(screen.getByRole('button', { name: `${copy.remove}: screen.png` }));
  expect(screen.getByText(copy.empty)).toBeVisible();
});

it('renders a download link for saved attachments', () => {
  render(
    <I18nProvider initialLocale="ru">
      <TaskAttachmentsField
        value={attachments}
        onChange={() => {}}
        getDownloadUrl={(attachment) => `/api/files/${attachment.id}`}
      />
    </I18nProvider>,
  );

  expect(screen.getByRole('link', { name: `${copy.download}: Макет.pdf` })).toHaveAttribute(
    'href',
    '/api/files/file-1',
  );
});

it('attaches files dropped onto the field', () => {
  render(
    <I18nProvider initialLocale="ru">
      <AttachmentsHarness />
    </I18nProvider>,
  );

  const field = screen.getByRole('group', { name: copy.title });
  const dataTransfer = {
    files: [new File(['dropped'], 'dropped.txt', { type: 'text/plain' })],
    types: ['Files'],
    dropEffect: 'none',
  };

  fireEvent.dragEnter(field, { dataTransfer });
  expect(screen.getByText(copy.dropActive)).toBeVisible();

  fireEvent.dragOver(field, { dataTransfer });
  fireEvent.drop(field, { dataTransfer });

  expect(screen.getByText('dropped.txt')).toBeVisible();
  expect(screen.getByText(copy.dropHint)).toBeVisible();
});

it('renders loading, disabled and error states', () => {
  const { rerender, container } = render(
    <I18nProvider initialLocale="ru">
      <TaskAttachmentsField value={attachments} onChange={() => {}} loading />
    </I18nProvider>,
  );

  expect(screen.getByRole('status')).toHaveTextContent(copy.loading);
  expect(screen.queryByRole('button', { name: copy.add })).not.toBeInTheDocument();

  rerender(
    <I18nProvider initialLocale="ru">
      <TaskAttachmentsField value={attachments} onChange={() => {}} disabled />
    </I18nProvider>,
  );

  expect(getFileInput(container)).toBeDisabled();
  expect(screen.getByRole('button', { name: copy.add })).toBeDisabled();

  rerender(
    <I18nProvider initialLocale="ru">
      <TaskAttachmentsField
        value={attachments}
        onChange={() => {}}
        error="Не удалось прикрепить файл"
      />
    </I18nProvider>,
  );

  expect(screen.getByRole('alert')).toHaveTextContent('Не удалось прикрепить файл');
});
