"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Trash2 } from "./Icons";
import "./confirm-action-dialog.css";

interface ConfirmActionDialogProps {
  title: string;
  description: ReactNode;
  confirmLabel: string;
  dismissLabel?: string;
  onDismiss: () => void;
  onConfirm: () => void;
  holdToConfirm?: boolean;
}

export function ConfirmActionDialog({ title, description, confirmLabel, dismissLabel = "Cancel", onDismiss, onConfirm, holdToConfirm = false }: ConfirmActionDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const holdTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [holding, setHolding] = useState(false);
  const [keyboardArmed, setKeyboardArmed] = useState(false);
  const confirmed = useRef(false);

  function stopHold() {
    if (holdTimer.current) clearTimeout(holdTimer.current);
    holdTimer.current = null;
    setHolding(false);
  }

  useEffect(() => () => {
    if (holdTimer.current) clearTimeout(holdTimer.current);
  }, []);
  const descriptionId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    return () => { if (dialog?.open) dialog.close(); };
  }, []);

  function finish(action: () => void) {
    if (confirmed.current) return;
    confirmed.current = true;
    stopHold();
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
        {holdToConfirm ? (
          <button type="button" className="confirm-action-danger workspace-hold-confirm" data-holding={holding}
            onPointerDown={(event) => {
              if (!event.isPrimary || event.button !== 0 || holdTimer.current) return;
              setKeyboardArmed(false);
              setHolding(true);
              holdTimer.current = setTimeout(() => finish(onConfirm), 850);
            }}
            onPointerMove={(event) => { const b = event.currentTarget.getBoundingClientRect(); if (event.clientX < b.left || event.clientX > b.right || event.clientY < b.top || event.clientY > b.bottom) stopHold(); }}
            onPointerUp={stopHold} onPointerLeave={stopHold} onPointerCancel={stopHold} onBlur={() => { stopHold(); setKeyboardArmed(false); }}
            onClick={(event) => {
              // Keyboard and assistive technology use a two-activation alternative.
              if (event.detail !== 0) return;
              if (keyboardArmed) finish(onConfirm);
              else setKeyboardArmed(true);
            }}
            aria-label={keyboardArmed ? `Confirm ${confirmLabel}; activate again` : `Hold to ${confirmLabel.toLowerCase()}, or activate twice using keyboard`}>
            <span>{keyboardArmed ? "Confirm removal" : holding ? "Keep holding…" : `Hold to ${confirmLabel.toLowerCase()}`}</span>
          </button>
        ) : <button type="button" className="confirm-action-danger" onClick={() => finish(onConfirm)}>{confirmLabel}</button>}
      </div>
    </dialog>
  );
}
