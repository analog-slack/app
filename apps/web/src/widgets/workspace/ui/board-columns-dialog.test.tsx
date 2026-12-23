import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { expect, it, vi } from 'vitest';

import { createDefaultColumns } from '@/entities/task';
import { dictionaries, I18nProvider } from '@/shared/i18n';

import { BoardColumnsDialog, type BoardColumnsDialogProps } from './board-columns-dialog';

const router = vi.hoisted(() => ({ refresh: vi.fn(), replace: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => router }));

const copy = dictionaries.ru.desk;
const columns = createDefaultColumns();
const taskCountByColumn = { todo: 2, inProgress: 1, review: 1, done: 1 };

function DialogHarness({
  onSubmit = () => {},
  loading = false,
  disabled = false,
  error,
}: Partial<Pick<BoardColumnsDialogProps, 'onSubmit' | 'loading' | 'disabled' | 'error'>>) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        {copy.columnsSettings.action}
      </button>
      <BoardColumnsDialog
        open={open}
        columns={columns}
        taskCountByColumn={taskCountByColumn}
        loading={loading}
        disabled={disabled}
        error={error}
        onOpenChange={setOpen}
        onSubmit={onSubmit}
      />
    </>
  );
}

function renderDialog(
  props: Partial<Pick<BoardColumnsDialogProps, 'onSubmit' | 'loading' | 'disabled' | 'error'>> = {},
) {
  return render(
    <I18nProvider initialLocale="ru">
      <DialogHarness {...props} />
    </I18nProvider>,
  );
}

it('keeps focus in the dialog and returns it to the opener', async () => {
  const user = userEvent.setup();
  renderDialog();

  const opener = screen.getByRole('button', { name: copy.columnsSettings.action });
  await user.click(opener);
  const dialog = await screen.findByRole('dialog', { name: copy.columnsSettings.title });
  await waitFor(() => expect(dialog.contains(document.activeElement)).toBe(true));

  await user.keyboard('{Escape}');
  await waitFor(() => expect(opener).toHaveFocus());
});

it('reorders columns with the keyboard', async () => {
  const user = userEvent.setup();
  renderDialog();

  await user.click(screen.getByRole('button', { name: copy.columnsSettings.action }));
  const dialog = await screen.findByRole('dialog', { name: copy.columnsSettings.title });
  within(dialog)
    .getByRole('button', {
      name: `${copy.columnsSettings.moveDown}: ${copy.columns.todo}`,
    })
    .focus();
  await user.keyboard('{Enter}');

  const inputs = within(dialog).getAllByRole('textbox').slice(0, 4);
  expect(inputs[0]).toHaveValue(copy.columns.inProgress);
  expect(inputs[1]).toHaveValue(copy.columns.todo);
  expect(inputs[2]).toHaveValue(copy.columns.review);
  expect(inputs[3]).toHaveValue(copy.columns.done);
});

it('shows a validation error for duplicate column names', async () => {
  const user = userEvent.setup();
  const onSubmit = vi.fn();
  renderDialog({ onSubmit });

  await user.click(screen.getByRole('button', { name: copy.columnsSettings.action }));
  const dialog = await screen.findByRole('dialog', { name: copy.columnsSettings.title });
  const reviewInput = within(dialog).getByRole('textbox', {
    name: `${copy.columnsSettings.columnName}: ${copy.columns.review}`,
  });
  await user.clear(reviewInput);
  await user.type(reviewInput, copy.columns.todo);
  await user.click(within(dialog).getByRole('button', { name: copy.actions.save }));

  expect(await within(dialog).findByRole('alert')).toHaveTextContent(
    copy.columnsSettings.duplicateError,
  );
  expect(onSubmit).not.toHaveBeenCalled();
});

it('renders loading, disabled and error states', async () => {
  const { rerender } = render(
    <I18nProvider initialLocale="ru">
      <BoardColumnsDialog
        open
        loading
        columns={columns}
        taskCountByColumn={taskCountByColumn}
        onOpenChange={() => {}}
        onSubmit={() => {}}
      />
    </I18nProvider>,
  );

  expect(screen.getByRole('dialog')).toHaveAttribute('aria-busy', 'true');
  expect(screen.getByRole('status', { name: copy.columnsSettings.loading })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: copy.actions.save })).toBeDisabled();

  rerender(
    <I18nProvider initialLocale="ru">
      <BoardColumnsDialog
        open
        disabled
        columns={columns}
        taskCountByColumn={taskCountByColumn}
        onOpenChange={() => {}}
        onSubmit={() => {}}
      />
    </I18nProvider>,
  );

  expect(
    screen.getByRole('textbox', {
      name: `${copy.columnsSettings.columnName}: ${copy.columns.todo}`,
    }),
  ).toBeDisabled();

  rerender(
    <I18nProvider initialLocale="ru">
      <BoardColumnsDialog
        open
        error="Не удалось сохранить колонки"
        columns={columns}
        taskCountByColumn={taskCountByColumn}
        onOpenChange={() => {}}
        onSubmit={() => {}}
      />
    </I18nProvider>,
  );

  expect(screen.getByRole('alert')).toHaveTextContent('Не удалось сохранить колонки');
});
