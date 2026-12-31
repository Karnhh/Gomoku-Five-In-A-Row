// The dialogs of the site.
import { useLayoutEffect, useRef } from 'react';
import type { ReactNode } from 'react';

interface Props {
  label: string;
  /** the id of the element that explains it */
  description: string;
  className: string;
  /** Escape; without it the dialog cannot be left that way */
  onCancel?: () => void;
  children: ReactNode;
}

/** Use the browser's focus trap and restore focus on close. A time-out ends only on the game clock. */
export default function Modal({ label, description, className, onCancel, children }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const element = dialog.current;
    if (!element) return;
    // Set the initial target before showModal focuses the first form field.
    const cancel = element.querySelector<HTMLButtonElement>('[data-dialog-cancel]');
    if (cancel) cancel.autofocus = true;
    element.showModal();
    return () => element.close();
  }, []);
  /** At the third Escape in a row Chrome closes any dialog, whatever the page says. One that has to stay opens again. */
  function stayOpen() {
    const element = dialog.current;
    if (element && !element.open && !onCancel) element.showModal();
  }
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
      onClose={stayOpen}
    >
      {children}
    </dialog>
  );
}
