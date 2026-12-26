import { useEffect, useId, useRef } from 'react';
import type { Translations } from '../i18n/translations';
import type { GameEntry } from '../types/game';
import { useDialogLightDismiss } from '../utils/dialog';

interface ConfirmDeleteDialogProps {
  game: GameEntry | null;
  t: Translations;
  onCancel: () => void;
  onConfirm: (game: GameEntry) => void;
}

export function ConfirmDeleteDialog({
  game,
  t,
  onCancel,
  onConfirm,
}: ConfirmDeleteDialogProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const headingId = useId();
  const isOpen = game !== null;

  useDialogLightDismiss(dialogRef, isOpen);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen) {
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [isOpen]);

  return (
    <dialog
      ref={dialogRef}
      className="modal-dialog modal-dialog--compact"
      aria-labelledby={headingId}
      onClose={() => {
        if (dialogRef.current) {
          dialogRef.current.returnValue = '';
        }
        onCancel();
      }}
      {...({ closedby: 'any' } as Record<string, string>)}
    >
      <div className="modal-header">
        <h1 id={headingId} className="modal-title">
          {t.confirmDeleteTitle}
        </h1>
      </div>

      {game && <p className="confirm-body">{t.confirmDeleteBody(game.title)}</p>}

      <div className="modal-footer">
        <button
          type="button"
          className="btn btn-secondary"
          autoFocus
          onClick={() => dialogRef.current?.close()}
        >
          {t.cancel}
        </button>
        <button
          type="button"
          className="btn btn-danger"
          onClick={() => {
            if (game) onConfirm(game);
          }}
        >
          {t.confirmDeleteButton}
        </button>
      </div>
    </dialog>
  );
}
