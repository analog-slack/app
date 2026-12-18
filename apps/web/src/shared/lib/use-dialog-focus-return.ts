'use client';

import { useCallback, useRef } from 'react';

export function useDialogFocusReturn() {
  const returnFocusRef = useRef<HTMLElement | null>(null);

  const onOpenAutoFocus = useCallback(() => {
    const activeElement = document.activeElement;
    returnFocusRef.current = activeElement instanceof HTMLElement ? activeElement : null;
  }, []);

  const onCloseAutoFocus = useCallback((event: Event) => {
    const target = returnFocusRef.current;
    returnFocusRef.current = null;
    if (!target || !target.isConnected) return;
    event.preventDefault();
    target.focus();
  }, []);

  return { onOpenAutoFocus, onCloseAutoFocus };
}
