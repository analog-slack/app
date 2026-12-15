import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import { Button } from '../Button/Button';
import { Dialog } from './Dialog';

it('закрывается по Escape и возвращает фокус', async () => {
  const user = userEvent.setup();
  const confirm = vi.fn();
  render(
    <Dialog
      title="Удалить?"
      description="Отменить нельзя"
      cancelLabel="Отмена"
      confirmLabel="Удалить"
      trigger={<Button>Открыть</Button>}
      onConfirm={confirm}
    />,
  );
  const trigger = screen.getByRole('button');
  await user.click(trigger);
  expect(screen.getByRole('dialog', { name: 'Удалить?' })).toBeVisible();
  await user.keyboard('{Escape}');
  await waitFor(() => expect(trigger).toHaveFocus());
  expect(confirm).not.toHaveBeenCalled();
  await user.click(trigger);
  await user.click(screen.getByRole('button', { name: 'Удалить' }));
  expect(confirm).toHaveBeenCalledOnce();
});

it('во время загрузки позволяет закрыть диалог без повторной отправки', async () => {
  const user = userEvent.setup();
  const confirm = vi.fn();
  render(
    <Dialog
      loading
      title="Сохранение"
      description="Дождитесь завершения"
      cancelLabel="Закрыть"
      confirmLabel="Сохранить"
      trigger={<Button>Открыть</Button>}
      onConfirm={confirm}
    />,
  );
  const trigger = screen.getByRole('button');
  await user.click(trigger);
  expect(screen.getByRole('button', { name: 'Сохранить' })).toBeDisabled();
  await user.click(screen.getByRole('button', { name: 'Закрыть' }));
  await waitFor(() => expect(trigger).toHaveFocus());
  expect(confirm).not.toHaveBeenCalled();
});
