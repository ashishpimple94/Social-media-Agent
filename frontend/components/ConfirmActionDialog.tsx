"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { Trash2 } from "./Icons";
import "./confirm-action-dialog.css";

interface ConfirmActionDialogProps {
  title: string;
  description: ReactNode;
  confirmLabel: string;
  dismissLabel?: string;
  onDismiss: () => void;
  onConfirm: () => void;
}

export function ConfirmActionDialog({ title, description, confirmLabel, dismissLabel = "Cancel", onDismiss, onConfirm }: ConfirmActionDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    return () => { if (dialog?.open) dialog.close(); };
  }, []);

  function finish(action: () => void) {
    dialogRef.current?.close();
    action();
  }

  return (
    <dialog ref={dialogRef} className="confirm-action-dialog" role="alertdialog" aria-labelledby={titleId} aria-describedby={descriptionId}
      onCancel={(event) => { event.preventDefault(); finish(onDismiss); }}>
      <div className="confirm-action-icon" aria-hidden="true"><Trash2 size={22} /></div>
      <h2 id={titleId}>{title}</h2>
      <p id={descriptionId}>{description}</p>
      <div className="confirm-action-buttons">
        <button type="button" autoFocus onClick={() => finish(onDismiss)}>{dismissLabel}</button>
        <button type="button" className="confirm-action-danger" onClick={() => finish(onConfirm)}>{confirmLabel}</button>
      </div>
    </dialog>
  );
}
