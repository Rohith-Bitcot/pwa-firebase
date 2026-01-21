"use client";
import React, { useState } from "react";
import Image from "next/image";
import styles from "./multi-image-preview.module.scss";

export interface MediaFile {
  id: string;
  url: string;
  file: File;
  type: "image" | "video";
  mimeType?: string;
}

interface MultiImagePreviewProps {
  isOpen: boolean;
  images: MediaFile[];
  onClose: () => void;
  onSend?: (images: MediaFile[]) => void;
  onRemove?: (imageId: string) => void;
  viewOnly?: boolean; 
  initialCaption?: string; 
}

const MultiImagePreview: React.FC<MultiImagePreviewProps> = ({
  isOpen,
  images,
  onClose,
  onSend,
  onRemove,
  viewOnly = false,
  initialCaption = "",
}) => {
  const [currentIndex, setCurrentIndex] = useState(0);

  // Reset state when modal opens/closes
  React.useEffect(() => {
    if (isOpen) {
      setCurrentIndex(0);
    }
  }, [isOpen]);

  if (!isOpen || images.length === 0) return null;

  const handlePrevious = () => {
    setCurrentIndex((prev) => (prev > 0 ? prev - 1 : images.length - 1));
  };

  const handleNext = () => {
    setCurrentIndex((prev) => (prev < images.length - 1 ? prev + 1 : 0));
  };

  const handleRemoveCurrentImage = () => {
    if (!onRemove) return;
    
    const currentImage = images[currentIndex];
    onRemove(currentImage.id);
    
    if (images.length === 1) {
      onClose();
    } else if (currentIndex >= images.length - 1) {
      setCurrentIndex(images.length - 2);
    }
  };

  const handleSend = () => {
    if (!onSend) return;
    onSend(images);
    setCurrentIndex(0);
  };


  return (
    <div className={styles.overlay}>
      <div className={styles.header}>
        <button className={styles.closeButton} onClick={onClose}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
            <path
              d="M18 6L6 18M6 6L18 18"
              stroke="white"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
        <div className={styles.counter}>
          {currentIndex + 1} / {images.length}
        </div>
        {!viewOnly && (
          <button className={styles.deleteButton} onClick={handleRemoveCurrentImage}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
              <path
                d="M3 6h18M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"
                stroke="white"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        )}
      </div>

      <div className={styles.imageContainer}>
        {images.length > 1 && (
          <button className={styles.navButton} onClick={handlePrevious}>
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none">
              <path
                d="M15 18L9 12L15 6"
                stroke="white"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        )}

        <div className={styles.imageWrapper}>
          {images[currentIndex].type === "video" ? (
            <video
              src={images[currentIndex].url}
              className={styles.previewVideo}
              controls
              preload="metadata"
              playsInline
            />
          ) : (
            <Image
              src={images[currentIndex].url}
              alt={`Preview ${currentIndex + 1}`}
              fill
              style={{ objectFit: "contain" }}
              priority
            />
          )}
        </div>

        {images.length > 1 && (
          <button className={styles.navButton} onClick={handleNext}>
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none">
              <path
                d="M9 18L15 12L9 6"
                stroke="white"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        )}
      </div>

      <div className={styles.thumbnailContainer}>
        {images.map((image, index) => (
          <div
            key={image.id}
            className={`${styles.thumbnail} ${
              index === currentIndex ? styles.activeThumbnail : ""
            }`}
            onClick={() => setCurrentIndex(index)}
          >
            {image.type === "video" ? (
              <>
                <video
                  src={image.url}
                  className={styles.thumbnailVideo}
                  preload="metadata"
                />
                <div className={styles.videoIndicator}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="white">
                    <path d="M8 5v14l11-7z" />
                  </svg>
                </div>
              </>
            ) : (
              <Image
                src={image.url}
                alt={`Thumbnail ${index + 1}`}
                fill
                style={{ objectFit: "cover" }}
              />
            )}
          </div>
        ))}
      </div>

      {!viewOnly && (
        <div className={styles.footer}>
          <button className={styles.sendButton} onClick={handleSend}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
              <path
                d="M22 2L11 13M22 2L15 22L11 13M22 2L2 8L11 13"
                stroke="white"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <span className={styles.sendText}>
              Send {images.length} {images.length === 1 ? 'item' : 'items'}
            </span>
          </button>
        </div>
      )}

      {viewOnly && initialCaption && (
        <div className={styles.captionDisplay}>
          <p>{initialCaption}</p>
        </div>
      )}
    </div>
  );
};

export default MultiImagePreview;

