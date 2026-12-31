import { useEffect, useRef, type ReactNode } from 'react';

interface ModalDialogProps {
  open: boolean;
  onClose: () => void;
  labelledBy: string;
  lightDismiss?: boolean;
  maxWidthClass?: string;
  variant?: 'center' | 'bottom-sheet';
  children: ReactNode;
}

export function ModalDialog({
  open,
  onClose,
  labelledBy,
  lightDismiss = false,
  maxWidthClass = 'max-w-md',
  variant = 'center',
  children,
}: ModalDialogProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const pressedOutsideRef = useRef(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open) {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [open]);

  const isOutsideDialogBox = (clientX: number, clientY: number, dialog: HTMLDialogElement) => {
    const rect = dialog.getBoundingClientRect();
    return (
      clientX < rect.left ||
      clientX > rect.right ||
      clientY < rect.top ||
      clientY > rect.bottom
    );
  };

  const closedByAttr = lightDismiss ? 'any' : 'closerequest';
  const supportsClosedBy =
    typeof HTMLDialogElement !== 'undefined' && 'closedBy' in HTMLDialogElement.prototype;

  const shellClassName =
    variant === 'bottom-sheet'
      ? `dialog-bottom-sheet w-full sm:w-[calc(100%-1.5rem)] ${maxWidthClass} rounded-t-3xl sm:rounded-3xl overflow-visible`
      : `w-[calc(100%-1.5rem)] ${maxWidthClass} rounded-3xl overflow-visible`;

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={labelledBy}
      {...({ closedby: closedByAttr } as Record<string, string>)}
      onClose={() => {
        const dialog = dialogRef.current;
        if (dialog) {
          dialog.returnValue = '';
        }
        if (open) {
          onClose();
        }
      }}
      onPointerDown={(e) => {
        if (!lightDismiss || supportsClosedBy) return;
        const dialog = dialogRef.current;
        if (!dialog) return;
        pressedOutsideRef.current = isOutsideDialogBox(e.clientX, e.clientY, dialog);
      }}
      onPointerUp={(e) => {
        if (!lightDismiss || supportsClosedBy) return;
        const dialog = dialogRef.current;
        if (!dialog) return;
        if (pressedOutsideRef.current && isOutsideDialogBox(e.clientX, e.clientY, dialog)) {
          dialog.close();
        }
        pressedOutsideRef.current = false;
      }}
      className={shellClassName}
    >
      {open ? children : null}
    </dialog>
  );
}
