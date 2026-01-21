import React from "react";
import styles from "./portal-home.module.scss";
import Image from "next/image";
import DefaultImage from "../../../public/images/portrait-handsome-male-doctor-stethoscope-600nw-2480850611.webp";
import { useAppSelector } from "@/store/hooks";
import { RootState } from "@/store/store";
import DecryptedContent from "../chat-portal/decrypted-content";

interface PractitionerCardProps {
  practitioner: any;
  onMessage: (e: React.MouseEvent, data: any) => void;
  conv?: any;
  pendingMessage?: any;
}

const PractitionerCard: React.FC<PractitionerCardProps> = ({
  practitioner,
  onMessage,
  conv,
  pendingMessage,
}) => {
  const { user } = useAppSelector((state: RootState) => state.user);

  const unreadCount = conv?.participants?.find((part: any) => part.user_id === String(user?.id))?.unread_count || 0;

  return (
    <div className={styles.practitionerCard}>
      <div className={styles.practitionerInfo}>
        <div className={styles.practitionerImage}>
          <Image
            src={
              practitioner?.avatar === null || practitioner?.avatar === ""
                ? DefaultImage
                : practitioner?.avatar
            }
            alt={practitioner?.name || "Practitioner"}
            width={56}
            height={56}
            className={styles.doctorImg}
          />
        </div>
        <div className={styles.practitionerDetails}>
          <h3 className={styles.practitionerName}>
            {practitioner?.name}{" "}
            {unreadCount > 0 && (
              <sup style={{ color: "red" }} className={styles.unreadCount}>
                ({unreadCount})
              </sup>
            )}
          </h3>
          <p className={styles.practitionerSpecialty}>
            {practitioner?.specialization}
          </p>
          {(pendingMessage || conv?.recent_message?.messageText) && (
            <div className={styles.recentMessagePreview} style={{ fontSize: '0.8rem', color: '#666', marginTop: '4px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '150px' }}>
              {pendingMessage ? (
                <span style={{ fontStyle: 'italic', display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <span className={styles.pendingIndicator}></span>
                  Sending: {pendingMessage.text || (pendingMessage.imageUrl ? "Image" : (pendingMessage.videoUrl ? "Video" : "Media"))}...
                </span>
              ) : (
                <DecryptedContent
                  content={conv?.recent_message?.messageText}
                  seed={`${conv.created_by}${conv.chat_id}`}
                  fallback="Encoded Message"
                />
              )}
            </div>
          )}
        </div>
      </div>
      <button
        className={styles.messageButton}
        onClick={(e) => onMessage(e, conv ?? practitioner)}
      >
        Message
      </button>
    </div>
  );
};

export default PractitionerCard;
