import React from 'react'
import styles from './media-action.module.scss'

interface MediaActionProps {
  isOpen: boolean;
  onClose: () => void;
  onTakePhoto?: () => void;
  onPhotoLibrary?: () => void;
  onBrowse?: () => void;
}

const MediaAction: React.FC<MediaActionProps> = ({
  isOpen,
  onClose,
  onTakePhoto,
  onPhotoLibrary,
}) => {
  if (!isOpen) return null;

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.modalContainer} onClick={(e) => e.stopPropagation()}>
        <div className={styles.actionGroup}>
          <button className={styles.actionButton} onClick={onTakePhoto}>
            Take Photo
          </button>
          <div className={styles.divider}></div>
          <button className={styles.actionButton} onClick={onPhotoLibrary}>
            Photo Library
          </button>
          <div className={styles.divider}></div>
          <button className={styles.actionButton} onClick={onClose}>
            Cancel
          </button>
        </div>

      </div>
    </div>
  )
}

export default MediaAction