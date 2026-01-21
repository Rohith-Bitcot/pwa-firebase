"use client";
import React from "react";
import styles from "./common-dialog-modal.module.scss";

interface CommonDialogModalProps {
  isOpen: boolean;
  title: string;
  onConfirm: () => void;
  onCancel: () => void;
  cancelText: string;
  confirmText: string;
}

const CommonDialogModal: React.FC<CommonDialogModalProps> = ({
  isOpen,
  title,
  onConfirm,
  onCancel,
  cancelText,
  confirmText,
}) => {
  if (!isOpen) return null;

  return (
    <div className={styles.modalOverlay}>
      <div className={styles.modalContent}>
        <h2 className={styles.modalTitle}>
            {title}
        </h2>
        <div className={styles.modalButtons}>
          <button className={styles.cancelButton} onClick={onCancel}>
            {cancelText}
          </button>
          <button className={styles.confirmButton} onClick={onConfirm}>
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
};

export default CommonDialogModal;