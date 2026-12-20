import { useLayoutEffect, useRef } from 'react';
import type { ReactNode } from 'react';

/** Use the browser's focus trap and restore focus on close. A time-out ends only on the game clock. */
export default function Modal({
  label,
  description,
  className,
  onCancel,
  children,
}: {
  label: string;
  description: string;
  className: string;
  onCancel?: () => void;
  children: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const element = dialog.current!;
    // Set the initial target before showModal focuses the first form field.
    const cancel = element.querySelector<HTMLButtonElement>('[data-dialog-cancel]');
    if (cancel) cancel.autofocus = true;
    element.showModal();
    return () => element.close();
  }, []);
  return (
    <dialog
      ref={dialog}
      className={className}
      aria-label={label}
      aria-describedby={description}
      onCancel={(event) => {
        event.preventDefault();
        onCancel?.();
      }}
    >
      {children}
    </dialog>
  );
}
